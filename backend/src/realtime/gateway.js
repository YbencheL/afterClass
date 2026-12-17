import { WebSocketServer } from "ws";
import { getWebSocketSessionFromCookieHeader } from '../middleware/auth.middleware.js';import { registerSocket, startHeartbeat } from "./connectionRegistry.js";
import WebSocket from "ws";
import { RateLimiterMemory } from "rate-limiter-flexible";
import codes from '../utils/errorCodes.js';
import { postMessage, getRoomMemberIds } from "../services/roomService.js";
import { sendToUser } from "./connectionRegistry.js";
import { publishRoomMessage } from "./publisher.js";

//Reject a WebSocket handshake using an HTTP response
function rejectUpgrade(socket, status, reason) {
    socket.end(
        `HTTP/1.1 ${status} ${reason}\r\n` + 'Connection: close\r\n' + 'Content-Length: 0\r\n\r\n'
    );
}

//send an error to the connected client as a WebSocket message
function sendSocketError(ws, code, message) {
    if (ws.readyState !== WebSocket.OPEN) {
        return;
    }

    ws.send(JSON.stringify({
        event: 'error',
        data: { code, message }
    }));
}

export function attachWebSocketGateway(server) {
    // reuse our existing HTTP server 
    // do not open another TCP port
    const wss = new WebSocketServer({
        noServer: true,
        maxPayload: 16 * 1024
    });

    //limit each user to 8 chat-message attempts every 10 seconds
    //all browser tabs belonging to that user share the same limit
    const messageLimiter = new RateLimiterMemory({
        points: 8,
        duration: 10
    });

    const stopHeartbeat = startHeartbeat();

    server.on('upgrade', async (req, socket, head) => {
        // prevent unhandled socket errors durning the handshake
        socket.on('error', () => socket.destroy());

        //accept upgrades only at /ws
        const pathname = req.url?.split('?')[0];

        if (pathname !== '/ws') {
            rejectUpgrade(socket, 404, 'Not Found');
            return;
        }

        //Browsers send an origin header
        //reject connections from other origins
        let expectedOrigin = process.env.FRONTEND_URL;
        if (expectedOrigin) {
            try {
                expectedOrigin = new URL(expectedOrigin).origin;
            } catch {
                // Keep raw value if not a full URL.
            }
        }
        if (!expectedOrigin || req.headers.origin !== expectedOrigin) {
            rejectUpgrade(socket, 403, 'Forbidden');
            return;
        }

        let user;
        let sessionId;

        try {
            const session = await getWebSocketSessionFromCookieHeader(req.headers.cookie);
            user = session.user;
            sessionId = session.sessionId;
        } catch (error) {
            rejectUpgrade(socket, 401, 'Unauthorized');
            return;
        }

        if (socket.destroyed)
            return;

        // complete the HTTP -> WebSocket upgrade
        wss.handleUpgrade(req, socket, head, (ws) => {
            registerSocket(user.id, ws, sessionId);

            //tell our WebSocket server about the new connection 
            wss.emit('connection', ws, req, user);
        });
    });

    wss.on('connection', (ws, req, user) => {
        console.log(`WebSocket connected: ${user.username}`);

        ws.on('message', async (raw, isBinary) => {
            try {
                //our protocol accepts JSON text, not binary messages
                if (isBinary) {
                    sendSocketError(ws, codes.VALIDATION_ERROR, 'Only JSON text messages are accepted');
                    return;
                }
                //convert the received text into a JavaScript object
                let input;

                try {
                    input = JSON.parse(raw.toString());
                } catch {
                    sendSocketError(ws, codes.VALIDATION_ERROR, 'Invalid JSON');
                    return;
                }
                //for now, we support only room.message
                if (!input || typeof input !== 'object' || input.event !== 'room.message'
                    || !input.data || typeof input.data !== 'object') {
                        sendSocketError(ws, codes.VALIDATION_ERROR, 'Invalid WebSocket message');
                        return ;
                }

                const { room_id, content } = input.data;

                //validation the room ID before sending it to Prisma
                const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

                if (typeof room_id !== 'string' || !uuidPattern.test(room_id)) {
                    sendSocketError(ws, codes.VALIDATION_ERROR, 'Invalid room ID');
                    return;
                }

                //prevent excessive message attempts from one user
                await messageLimiter.consume(user.id);

                // reuse our HTTP chat service
                // it checks membership , validates content and saves the message inside
                //a PostgreSQL transaction
                const message = await postMessage(room_id, user.id, content);
                
                //broadcast the saved message to authorized members.
                await publishRoomMessage(message); 
            } catch (error) {
                //tell the clients when they send to many messages
                if (typeof error?.msBeforeNext === 'number') {
                    sendSocketError(ws, codes.RATE_LIMITED, 'Too many messages, please slow down');
                    return;
                }

                // Handle expected errors such as NOT_ROOM_MEMBER
                if (error?.isOperational) {
                    sendSocketError(ws, error.code, error.message);
                    return;
                }

                //don't expose unexpected internal errors to the client 
                console.error('WebSocket message error:', error);
                sendSocketError(ws, codes.INTERNAL, 'Internal server error');
            }
        });

        ws.on('error', error => {
            console.error('WebSocket error', error.message);
        });

        ws.on('close', () => {
            console.log(`WebSocket disconnected: ${user.username}`);
        });
    });

    //return a cleanup function for graceful shutdown 
    return () => {
        stopHeartbeat();

        for (const ws of wss.clients) {
            ws.terminate();
        }
        wss.close();
    };
}

