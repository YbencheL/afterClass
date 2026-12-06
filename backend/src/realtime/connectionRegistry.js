import WebSocket from "ws";

// userId -> Set of connected webSocket objects
// user can be connected from multiple browser tabs
const connections = new Map();

export function registerSocket(userId, ws, sessionId) {
    ws.sessionId = sessionId;
    let sockets = connections.get(userId);

    if (!sockets) {
        sockets = new Set();
        connections.set(userId, sockets);
    }

    sockets.add(ws);
    ws.isAlive = true;

    //the client replied to our heartbeat ping
    ws.on('pong', () => {
        ws.isAlive = true;
    });

    //automatically remove disconnected sockets 
    ws.on('close', () => {
        unregisterSocket(userId, ws);
    });
}

export function unregisterSocket(userId, ws) {
    const sockets = connections.get(userId);

    if (!sockets) 
        return;

    sockets.delete(ws);

    //remove the user when no sockets remain
    if (sockets.size === 0) {
        connections.delete(userId);
    }
}

export function sendToUser(userId, event, data) {
    const sockets = connections.get(userId);

    if (!sockets)
        return;

    //all real-time events use the same JSON format
    const payload = JSON.stringify({ event, data});

    for (const ws of sockets) {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(payload);
        }
    }
}

export function isOnline(userId) {
    const sockets = connections.get(userId);

    return sockets ? [...sockets].some(ws => ws.readyState === WebSocket.OPEN) : false;
}

export function closeUserSockets(userId) {
    const sockets = connections.get(userId);

    if (!sockets)
        return;

    // used later for account deletion or session revocation
    for (const ws of sockets) {
        ws.close(1008, 'Access revoked');
    }
}

export function startHeartbeat() {
    const interval = setInterval(() => {
        for (const sockets of connections.values()) {
            for (const ws of sockets) {
                // a previous ping was not answered
                if (ws.isAlive === false) {
                    ws.terminate();
                    continue;
                }

                ws.isAlive = false;
                ws.ping();
            }
        }
    }, 30000);

    //this interval alone should not keep Node,js running
    interval.unref();

    return () => clearInterval(interval);
}


export function closeSessionSockets(userId, sessionId, code = 1008, reason = 'Session revoked') {
    const sockets = connections.get(userId);

    if (!sockets || !sessionId)
        return;

    for (const ws of sockets) {
        if (ws.sessionId === sessionId && ws.readyState === WebSocket.OPEN) {
            ws.close(code, reason);
        }
    }
}