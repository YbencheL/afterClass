// backend/prisma/seed.js
import '../src/db.js';
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import prisma from '../src/db.js';

const DEMO_PASSWORD = 'Password123!';
const EMAIL_DOMAIN = 'seed.local';

const CATEGORY_DEFAULT_IMAGE = {
    sports: '/events/defaults/sports.png',
    games: '/events/defaults/games.png',
    education: '/events/defaults/education.png',
    social: '/events/defaults/social.png',
    arts: '/events/defaults/art.png',
    outdoors: '/events/defaults/outdoors.png',
    technology: '/events/defaults/technology.png',
    other: '/events/defaults/others.png',
};

const CATEGORY_GALLERY_EXTRAS = {
    sports: [
        '/events/defaults/outdoors.png',
        '/events/defaults/social.png',
        '/events/defaults/others.png',
    ],
    games: [
        '/events/defaults/social.png',
        '/events/defaults/education.png',
        '/events/defaults/others.png',
    ],
    education: [
        '/events/defaults/technology.png',
        '/events/defaults/social.png',
        '/events/defaults/others.png',
    ],
    social: [
        '/events/defaults/outdoors.png',
        '/events/defaults/art.png',
        '/events/defaults/games.png',
    ],
    arts: [
        '/events/defaults/social.png',
        '/events/defaults/outdoors.png',
        '/events/defaults/others.png',
    ],
    outdoors: [
        '/events/defaults/sports.png',
        '/events/defaults/social.png',
        '/events/defaults/art.png',
    ],
    technology: [
        '/events/defaults/education.png',
        '/events/defaults/social.png',
        '/events/defaults/games.png',
    ],
    other: [
        '/events/defaults/social.png',
        '/events/defaults/outdoors.png',
        '/events/defaults/art.png',
    ],
};

function buildEventGallery(category, count) {
    const primary = CATEGORY_DEFAULT_IMAGE[category] ?? CATEGORY_DEFAULT_IMAGE.other;
    const extras = CATEGORY_GALLERY_EXTRAS[category] ?? CATEGORY_GALLERY_EXTRAS.other;
    return [primary, ...extras].slice(0, Math.max(1, Math.min(count, 4)));
}

const NAMES = [
    'Amine', 'Yasmine', 'Omar', 'Salma', 'Youssef', 'Khadija', 'Hamza', 'Imane',
    'Mehdi', 'Zineb', 'Anas', 'Hajar', 'Ilyas', 'Sara', 'Reda', 'Meryem',
    'Bilal', 'Nada', 'Zakaria', 'Aya', 'Ayoub', 'Lina', 'Soufiane', 'Rania',
    'Walid', 'Fatima', 'Karim', 'Houda', 'Adam', 'Ghita', 'Tarik', 'Soukaina',
    'Hicham', 'Nour', 'Idriss', 'Kenza', 'Marouane', 'Siham', 'Yahya', 'Dounia',
    'Nabil', 'Chaimae', 'Rami', 'Sofia', 'Taha', 'Ines',
];

const BIOS = [
    'CS student at 1337 Benguerir. Always down for 5v5 football or a late-night hackathon.',
    'Love morning runs, coffee talks at the Student Center, and outdoor campus events.',
    'EMINES student into chess, strategy board games, and padel matches.',
    'Photography & sunset walk enthusiast exploring Green City Park.',
    'Working on AI & web projects — let us grab a study session at the Learning Center!',
    'Music, open mic nights, and weekend cooking hangouts with campus friends.',
];

// [category, title, place, description, needed_people, imageCount]
const UPCOMING_TEMPLATES = [
    ['sports', 'Friendly 5v5 Football Match', 'Main Football Field & Track, UM6P Benguerir', 'Casual 5v5 evening match on pitch B. All skill levels welcome, bibs provided!', 10, 4],
    ['sports', 'Sunset Padel Doubles', 'Sports Complex & Padel Courts, UM6P Benguerir', 'Friendly rotating doubles at the UM6P padel courts. Extra rackets available.', 4, 3],
    ['sports', 'Morning 5K Campus Run', 'Main Football Field & Track, UM6P Benguerir', 'Easy conversational pace around the track and Green City Park.', 12, 3],
    ['sports', 'Basketball 3v3 Pickup', 'Sports Complex & Padel Courts, UM6P Benguerir', 'Fast-paced 3v3 games right after classes.', 9, 2],
    ['games', 'Campus Chess Evening', 'Student Center, UM6P Benguerir', 'Rapid & blitz friendly games at the Student Center lounge. Boards provided!', 8, 3],
    ['games', 'Board Games & Catan Night', 'Student Residences, UM6P Benguerir', 'Catan, Codenames, Uno and tea in the residence common lounge.', 3, 2], // locked/full event
    ['games', 'EA FC Knockout Tournament', 'Student Center, UM6P Benguerir', '16-player bracket at the Student Center gaming corner.', 16, 4],
    ['education', 'Algorithms & Graph Theory Prep', 'Learning Center & Library, UM6P Benguerir', 'Working through BFS/DFS and dynamic programming problems together.', 8, 2],
    ['education', 'Linear Algebra Revision Jam', 'Learning Center & Library, UM6P Benguerir', 'Solving past exam papers in study room 3.', 10, 1],
    ['education', 'English & Darija Speaking Club', 'Cafeteria & Coffee Lounge, UM6P Benguerir', 'Relaxed language practice over coffee on the cafeteria terrace.', 12, 2],
    ['education', 'AI Research Paper Reading', 'StartGate Innovation Hub, UM6P Benguerir', 'Weekly discussion on LLM agents and practical architectures.', 10, 3],
    ['social', 'Coffee & Catch-up', 'Cafeteria & Coffee Lounge, UM6P Benguerir', 'Take a break between sessions and meet new people over coffee.', 8, 3],
    ['social', 'Outdoor Cinema Night', 'ABS & Auditorium, UM6P Benguerir', 'We vote on the movie at 19:30 and watch together with popcorn.', 25, 4],
    ['social', 'Freshers Welcome Meetup', 'Student Center, UM6P Benguerir', 'Say hi, swap tips about Benguerir campus, and make friends.', 18, 2],
    ['social', 'Picnic on the Green Lawn', 'Green City Park, Benguerir', 'Bring snacks or drinks to share on the park grass.', 14, 3],
    ['arts', 'Campus Sketching & Watercolors', 'ABS & Auditorium, UM6P Benguerir', 'Bring a sketchbook or borrow pencils — chill creative hour.', 10, 3],
    ['arts', 'Acoustic Open Mic Night', 'Student Center, UM6P Benguerir', 'Guitars, poetry, singing, or just cheering in the crowd!', 20, 2],
    ['arts', 'Golden Hour Photography Walk', 'UM6P Main Gate, Avenue Mohammed VI', 'Walking from Main Gate through the Pergola for golden hour shots.', 8, 4],
    ['outdoors', 'Sunset Walk Group', 'Green City Park, Benguerir', 'Relaxed evening walk through the park trails and lakes.', 10, 3],
    ['outdoors', 'Green City Cycling Loop', 'North Gate, UM6P Benguerir', '12 km loop around Benguerir Green City. Bring your own bike.', 12, 2],
    ['outdoors', 'Stargazing & Astronomy Night', 'Green City Park, Benguerir', 'Telescope setup away from campus lights — bring a warm jacket!', 16, 1],
    ['technology', 'Late Night Build & Hack Session', '1337 Coding School, UM6P Benguerir', 'Bring your side project and build alongside fellow devs.', 14, 3],
    ['technology', 'Full-Stack React + Prisma Workshop', '1337 Coding School, UM6P Benguerir', 'Hands-on mini app sprint from schema to UI.', 15, 2],
    ['technology', 'Startup Pitch Feedback Circle', 'StartGate Innovation Hub, UM6P Benguerir', 'Practice 3-minute pitches and get constructive peer feedback.', 12, 1],
    ['other', 'Community Cooking Night', 'Student Residences, UM6P Benguerir', 'Tagine and dessert together in the shared residence kitchen.', 8, 3],
    ['other', 'Book Swap & Coffee', 'Learning Center & Library, UM6P Benguerir', 'Bring a book you finished and swap it for something new.', 12, 2],
];

// [category, title, place, description, defaultImage, daysAgo, needed, reviews, photos, comments]
const PAST_MEMORY_TEMPLATES = [
    [
        'outdoors',
        'Sunset Walk Group',
        'Green City Park, Benguerir',
        'Golden hour walk across the Green City park trails followed by mint tea.',
        '/events/defaults/outdoors.png',
        2,
        10,
        [
            [5, 'Fun group, nice route and great conversations the whole way!'],
            [5, 'Best way to unwind after a busy week of classes.'],
            [4, 'Loved the sunset spot near the park fountain.'],
        ],
        [
            ['/events/defaults/outdoors.png', 'Golden hour along the park trail'],
            ['/events/defaults/social.png', 'Tea stop after the walk'],
        ],
        [
            'Such a wholesome evening, count me in for the next one!',
            'The weather in Benguerir was perfect that day.',
        ],
    ],
    [
        'games',
        'Chess Game Play & Blitz Night',
        'Student Center, UM6P Benguerir',
        'Friendly 5-minute blitz matches and puzzle challenges at the Student Center.',
        '/events/defaults/games.png',
        3,
        12,
        [
            [5, 'The rematch was the highlight. Everyone was so welcoming!'],
            [5, 'Learned three new openings from Omar.'],
        ],
        [
            ['/events/defaults/games.png', 'Final blitz tiebreaker board'],
            ['/events/defaults/education.png', 'Analyzing endgames afterward'],
        ],
        [
            'Next time we should run a Swiss mini-league!',
            'That queen sac in round 4 was unreal.',
        ],
    ],
    [
        'sports',
        'Inter-School 5v5 Football Cup',
        'Main Football Field & Track, UM6P Benguerir',
        'Friendly tournament between 1337, EMINES, and ABS students under the floodlights.',
        '/events/defaults/sports.png',
        4,
        15,
        [
            [5, 'Great energy, even when the final went to penalties!'],
            [4, 'Super organized, fair teams and plenty of water.'],
        ],
        [
            ['/events/defaults/sports.png', 'Kickoff under the stadium lights'],
            ['/events/defaults/outdoors.png', 'Team celebration after penalties'],
        ],
        [
            'Rematch next Friday for sure!',
            'Shoutout to the goalkeeper for those two saves.',
        ],
    ],
    [
        'technology',
        '1337 Overnight Hackathon Sprint',
        '1337 Coding School, UM6P Benguerir',
        '12 hours of building campus tools, pizza breaks, and live 2-minute demos.',
        '/events/defaults/technology.png',
        5,
        16,
        [
            [5, 'Shipped a working prototype and met awesome teammates!'],
            [5, 'Best demo night this semester.'],
        ],
        [
            ['/events/defaults/technology.png', 'Midnight debugging in cluster 2'],
            ['/events/defaults/social.png', 'Demo day applause'],
        ],
        [
            'Still amazed how much got built in 12 hours.',
            'Thank you for organizing the mentors and coffee!',
        ],
    ],
    [
        'social',
        'Coffee & Language Exchange',
        'Cafeteria & Coffee Lounge, UM6P Benguerir',
        'Swapping French, Arabic, English, and Spanish stories over espresso.',
        '/events/defaults/social.png',
        6,
        12,
        [
            [5, 'Met 6 new people from different programs in one hour!'],
            [4, 'Super chill atmosphere on the terrace.'],
        ],
        [
            ['/events/defaults/social.png', 'Morning espresso table'],
            ['/events/defaults/others.png', 'Language prompt cards'],
        ],
        [
            'Looking forward to doing this every Wednesday!',
        ],
    ],
    [
        'arts',
        'Canvas Sketching & Acoustic Jam',
        'ABS & Auditorium, UM6P Benguerir',
        'Open-air sketching while acoustic guitarists played indie classics.',
        '/events/defaults/art.png',
        9,
        14,
        [
            [5, 'So peaceful and inspiring — loved the live guitar backdrop.'],
        ],
        [
            ['/events/defaults/art.png', 'Watercolor studies at sunset'],
            ['/events/defaults/social.png', 'Acoustic jam circle'],
        ],
        [
            'Can we make this a monthly thing at the auditorium terrace?',
        ],
    ],
    [
        'education',
        'Distributed Systems Study Jam',
        'Learning Center & Library, UM6P Benguerir',
        'Whiteboard walkthrough of Raft, consensus, and exam practice problems.',
        '/events/defaults/education.png',
        11,
        10,
        [
            [5, 'Finally understood Raft leader election thanks to this group!'],
        ],
        [
            ['/events/defaults/education.png', 'Whiteboard notes at the library'],
        ],
        [
            'Saved my midterm grade, thank you!',
        ],
    ],
    [
        'sports',
        'Weekend Padel Friendly Ladder',
        'Sports Complex & Padel Courts, UM6P Benguerir',
        'King-of-the-court rotating pairs for 2 hours of nonstop padel.',
        '/events/defaults/sports.png',
        13,
        8,
        [
            [5, 'Nonstop rallies and super balanced pairs.'],
        ],
        [
            ['/events/defaults/sports.png', 'Court 2 final rally'],
        ],
        [
            'My arms are still sore haha, great session!',
        ],
    ],
    [
        'other',
        'Campus Zero-Waste Cleanup & Picnic',
        'Main Campus Plaza, UM6P Benguerir',
        'Morning campus volunteer cleanup followed by a shared lunch picnic.',
        '/events/defaults/others.png',
        16,
        20,
        [
            [5, 'Felt great giving back to the campus and sharing food afterward.'],
        ],
        [
            ['/events/defaults/others.png', 'Volunteer crew at the Pergola'],
            ['/events/defaults/outdoors.png', 'Post-cleanup picnic'],
        ],
        [
            'Proud of our community!',
        ],
    ],
];

const HOURS = [9, 11, 14, 16, 18, 19, 20];

function futureStart(index) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 1 + (index % 14));
    date.setUTCHours(HOURS[index % HOURS.length], 0, 0, 0);
    return date;
}

async function main() {
    const already = await prisma.user.count({
        where: { email: { endsWith: `@${EMAIL_DOMAIN}` } },
    });

    if (already > 0) {
        console.log(`Seed data already exists (${already} users). Reset the database first.`);
        return;
    }

    const password_hash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const now = new Date();

    // 1. Create 46 campus users (plus dedicated fresh & admin test accounts)
    const users = [];
    for (let i = 0; i < NAMES.length; i++) {
        const name = NAMES[i];
        const username = `${name.toLowerCase()}_${String(i + 1).padStart(2, '0')}`;
        const user = await prisma.user.create({
            data: {
                username,
                email: `${username}@${EMAIL_DOMAIN}`,
                password_hash,
                display_name: name,
                bio: BIOS[i % BIOS.length],
                created_at: new Date(now.getTime() - (35 - (i % 25)) * 24 * 60 * 60 * 1000),
            },
        });
        users.push(user);
    }

    // Fresh account with NO active created event and NO active applications
    // (ideal for testing Create Event, multi-image upload, and the ticket-cut Apply flow!)
    const freshUser = await prisma.user.create({
        data: {
            username: 'fresh_tester',
            email: `fresh@${EMAIL_DOMAIN}`,
            password_hash,
            display_name: 'Fresh Tester',
            bio: 'New to AfterClass! Ready to host my first event and try out campus activities.',
            created_at: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
        },
    });

    // Dedicated seed admin account (for testing /admin user management)
    const seedAdmin = await prisma.user.create({
        data: {
            username: 'campus_admin',
            email: `admin@${EMAIL_DOMAIN}`,
            password_hash,
            display_name: 'Campus Admin',
            bio: 'Platform administrator account for local testing.',
            role: 'admin',
            created_at: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000),
        },
    });
    console.log(`Created ${users.length + 2} users (including fresh_tester and campus_admin)`);

    // 2. Friendships (leaves some users NOT friends so both "Friends" & "Add friend" can be tested!)
    const friendships = [];
    for (let i = 0; i < users.length; i++) {
        for (let offset = 1; offset <= 10; offset++) {
            const target = users[(i + offset) % users.length];
            friendships.push({ user_id: users[i].id, friend_id: target.id, status: 'accepted', created_at: now });
            friendships.push({ user_id: target.id, friend_id: users[i].id, status: 'accepted', created_at: now });
        }
    }
    // Give fresh_tester a handful of friends so Invite Friends modal is populated right away
    for (const target of users.slice(0, 6)) {
        friendships.push({ user_id: freshUser.id, friend_id: target.id, status: 'accepted', created_at: now });
        friendships.push({ user_id: target.id, friend_id: freshUser.id, status: 'accepted', created_at: now });
    }
    // Seed a couple of incoming pending friend requests for primaryUser and freshUser
    const pendingRequesters = users.slice(12, 14);
    for (const requester of pendingRequesters) {
        friendships.push({ user_id: requester.id, friend_id: primaryUser.id, status: 'pending', created_at: now });
        friendships.push({ user_id: requester.id, friend_id: freshUser.id, status: 'pending', created_at: now });
    }
    await prisma.friendship.createMany({ data: friendships, skipDuplicates: true });
    console.log('Created friend network (including pending requests)');

    // 3. Upcoming events with multi-image galleries (event_images + synced cover_image_url)
    const LOCKED_EVENT_INDEX = 5; // Board Games & Catan Night (needed_people = 3)
    const upcomingEvents = [];
    let eventImageCount = 0;

    for (let i = 0; i < UPCOMING_TEMPLATES.length; i++) {
        const [category, title, place, description, neededPeople, imageCount] = UPCOMING_TEMPLATES[i];
        const creator = users[i];
        const starts_at = futureStart(i);
        const ends_at = new Date(starts_at.getTime() + 2 * 60 * 60 * 1000);
        const gallery = buildEventGallery(category, imageCount);
        const status = i === LOCKED_EVENT_INDEX ? 'locked' : 'open';

        const event = await prisma.event.create({
            data: {
                creator_id: creator.id,
                title,
                category,
                place,
                description,
                cover_image_url: gallery[0],
                needed_people: neededPeople,
                starts_at,
                ends_at,
                status,
                room: { create: {} },
                images: {
                    create: gallery.map((image_url, position) => ({
                        image_url,
                        position,
                    })),
                },
            },
            include: { room: { select: { id: true } } },
        });
        upcomingEvents.push(event);
        eventImageCount += gallery.length;
    }

    // One cancelled upcoming event (tests cancelled badge, filters, system message & notifications)
    const cancelledStart = futureStart(10);
    cancelledStart.setUTCHours(20, 0, 0, 0);
    const cancelledGallery = buildEventGallery('social', 2);
    const cancelledEvent = await prisma.event.create({
        data: {
            creator_id: users[42].id,
            title: 'Rooftop Acoustic Night (Cancelled)',
            category: 'social',
            place: 'ABS & Auditorium, UM6P Benguerir',
            description: 'Cancelled due to windy weather forecast — will reschedule next week.',
            cover_image_url: cancelledGallery[0],
            needed_people: 12,
            starts_at: cancelledStart,
            ends_at: new Date(cancelledStart.getTime() + 2 * 60 * 60 * 1000),
            status: 'cancelled',
            room: { create: {} },
            images: {
                create: cancelledGallery.map((image_url, position) => ({
                    image_url,
                    position,
                })),
            },
        },
        include: { room: { select: { id: true } } },
    });
    eventImageCount += cancelledGallery.length;
    console.log(
        `Created ${upcomingEvents.length} upcoming events (+1 cancelled) with ${eventImageCount} gallery images`,
    );

    // 4. Applications, group chats, unread states & notifications
    const messagesToSeed = [];
    const notificationsToSeed = [];
    const primaryUser = users[0]; // amine_01
    const primaryEvent = upcomingEvents[0]; // Friendly 5v5 Football Match (4 images!)
    const lockedEvent = upcomingEvents[LOCKED_EVENT_INDEX];

    // 4a. Fill amine_01's own event with 3 accepted members + 3 pending requests
    //     (great for testing New requests, Total members, clickable profiles, accept/reject/kick, and chat!)
    const primaryAccepted = [users[26], users[27], users[28]];
    const primaryPending = [users[29], users[30], users[31]];

    for (let i = 0; i < primaryAccepted.length; i++) {
        const applicant = primaryAccepted[i];
        await prisma.application.create({
            data: {
                event_id: primaryEvent.id,
                applicant_id: applicant.id,
                status: 'accepted',
                created_at: new Date(now.getTime() - (6 - i) * 30 * 60 * 1000),
            },
        });
        await prisma.roomReadState.create({
            data: { room_id: primaryEvent.room.id, user_id: applicant.id },
        });
    }

    for (let i = 0; i < primaryPending.length; i++) {
        const applicant = primaryPending[i];
        await prisma.application.create({
            data: {
                event_id: primaryEvent.id,
                applicant_id: applicant.id,
                status: 'pending',
                created_at: new Date(now.getTime() - (3 - i) * 15 * 60 * 1000),
            },
        });
        notificationsToSeed.push({
            user_id: primaryUser.id,
            event_id: primaryEvent.id,
            type: 'applied',
            is_read: false,
            created_at: new Date(now.getTime() - (3 - i) * 15 * 60 * 1000),
        });
    }

    // Seed lively chat messages in amine_01's event (including a system message)
    const primaryChatMessages = [
        {
            room_id: primaryEvent.room.id,
            sender_id: null,
            type: 'system',
            content: `${primaryAccepted[0].display_name} joined the event.`,
            created_at: new Date(now.getTime() - 90 * 60 * 1000),
        },
        {
            room_id: primaryEvent.room.id,
            sender_id: primaryUser.id,
            type: 'user',
            content: 'Welcome to the group chat! Meet 10 mins before kickoff near pitch B bleachers.',
            created_at: new Date(now.getTime() - 60 * 60 * 1000),
        },
        {
            room_id: primaryEvent.room.id,
            sender_id: primaryAccepted[0].id,
            type: 'user',
            content: 'I can bring a spare ball and bibs if needed!',
            created_at: new Date(now.getTime() - 40 * 60 * 1000),
        },
        {
            room_id: primaryEvent.room.id,
            sender_id: primaryAccepted[1].id,
            type: 'user',
            content: 'Awesome, see you all on the pitch. Does anyone have extra shin guards?',
            created_at: new Date(now.getTime() - 25 * 60 * 1000),
        },
        {
            room_id: primaryEvent.room.id,
            sender_id: primaryAccepted[2].id,
            type: 'user',
            content: 'I have an extra pair — I will bring them along!',
            created_at: new Date(now.getTime() - 10 * 60 * 1000),
        },
    ];
    await prisma.message.createMany({ data: primaryChatMessages });

    // 4b. Fill lockedEvent (needed_people = 3) so status === 'locked' matches real capacity 3/3!
    const lockedMembers = [users[32], users[33], users[34]];
    for (const member of lockedMembers) {
        await prisma.application.create({
            data: {
                event_id: lockedEvent.id,
                applicant_id: member.id,
                status: 'accepted',
                created_at: new Date(now.getTime() - 45 * 60 * 1000),
            },
        });
        await prisma.roomReadState.create({
            data: { room_id: lockedEvent.room.id, user_id: member.id },
        });
    }
    messagesToSeed.push({
        room_id: lockedEvent.room.id,
        sender_id: null,
        type: 'system',
        content: 'Event is now full and locked!',
        created_at: new Date(now.getTime() - 30 * 60 * 1000),
    });

    // 4c. Spread remaining non-creator users across other upcoming events (one active event each!)
    const otherApplicants = users.slice(35, 42);
    for (let i = 0; i < otherApplicants.length; i++) {
        const applicant = otherApplicants[i];
        const targetIndex = [1, 2, 3, 4, 6, 7, 11][i % 7];
        const targetEvent = upcomingEvents[targetIndex];
        const status = i % 3 === 2 ? 'pending' : 'accepted';

        await prisma.application.create({
            data: {
                event_id: targetEvent.id,
                applicant_id: applicant.id,
                status,
                created_at: new Date(now.getTime() - (20 + i) * 60 * 1000),
            },
        });

        if (status === 'accepted') {
            await prisma.roomReadState.create({
                data: { room_id: targetEvent.room.id, user_id: applicant.id },
            });
            messagesToSeed.push({
                room_id: targetEvent.room.id,
                sender_id: applicant.id,
                type: 'user',
                content: `Hey everyone! Excited for ${targetEvent.title} at ${targetEvent.place.split(',')[0]}.`,
                created_at: new Date(now.getTime() - (15 - i) * 60 * 1000),
            });
        } else {
            notificationsToSeed.push({
                user_id: targetEvent.creator_id,
                event_id: targetEvent.id,
                type: 'applied',
                is_read: false,
                created_at: now,
            });
        }
    }

    // 4d. Give amine_01 non-overlapping participation states across upcoming events
    //     so My Events, Explore status badges, Leave/Cancel request, and Unread chat can all be tested!
    //     - upcomingEvents[1] (day +2, 11:00): accepted (with unread chat messages!)
    //     - upcomingEvents[2] (day +3, 14:00): pending (test Cancel request)
    //     - upcomingEvents[3] (day +4, 16:00): rejected (test Request declined badge)
    //     - cancelledEvent (day +11, 20:00): rejected + cancelled notification
    const joinedEvent = upcomingEvents[1];
    const pendingEvent = upcomingEvents[2];
    const rejectedEvent = upcomingEvents[3];

    await prisma.application.create({
        data: {
            event_id: joinedEvent.id,
            applicant_id: primaryUser.id,
            status: 'accepted',
            created_at: new Date(now.getTime() - 4 * 60 * 60 * 1000),
        },
    });
    const firstJoinedMsg = await prisma.message.create({
        data: {
            room_id: joinedEvent.room.id,
            sender_id: joinedEvent.creator_id,
            type: 'user',
            content: 'Hey! Court 2 is booked from 11:00. Who needs an extra racket?',
            created_at: new Date(now.getTime() - 3 * 60 * 60 * 1000),
        },
    });
    // Place amine_01's read cursor before the newer unread message below
    await prisma.roomReadState.create({
        data: {
            room_id: joinedEvent.room.id,
            user_id: primaryUser.id,
            last_read_message_id: firstJoinedMsg.id,
        },
    });
    messagesToSeed.push(
        {
            room_id: joinedEvent.room.id,
            sender_id: joinedEvent.creator_id,
            type: 'user',
            content: 'Just a heads up — I brought two spare cans of padel balls!',
            created_at: new Date(now.getTime() - 20 * 60 * 1000),
        },
        {
            room_id: joinedEvent.room.id,
            sender_id: users[35].id,
            type: 'user',
            content: 'Nice, I am heading over 5 minutes early to warm up.',
            created_at: new Date(now.getTime() - 12 * 60 * 1000),
        },
    );

    await prisma.application.create({
        data: {
            event_id: pendingEvent.id,
            applicant_id: primaryUser.id,
            status: 'pending',
            created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        },
    });
    await prisma.application.create({
        data: {
            event_id: rejectedEvent.id,
            applicant_id: primaryUser.id,
            status: 'rejected',
            created_at: new Date(now.getTime() - 5 * 60 * 60 * 1000),
        },
    });
    await prisma.application.create({
        data: {
            event_id: cancelledEvent.id,
            applicant_id: primaryUser.id,
            status: 'rejected',
            created_at: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        },
    });
    messagesToSeed.push({
        room_id: cancelledEvent.room.id,
        sender_id: null,
        type: 'system',
        content: 'This event was cancelled by its creator.',
        created_at: new Date(now.getTime() - 60 * 60 * 1000),
    });

    // Diverse notifications for amine_01
    notificationsToSeed.push(
        {
            user_id: primaryUser.id,
            event_id: joinedEvent.id,
            type: 'accepted',
            is_read: false,
            created_at: new Date(now.getTime() - 3 * 60 * 60 * 1000),
        },
        {
            user_id: primaryUser.id,
            event_id: upcomingEvents[4].id,
            type: 'invited',
            is_read: false,
            created_at: new Date(now.getTime() - 90 * 60 * 1000),
        },
        {
            user_id: primaryUser.id,
            event_id: rejectedEvent.id,
            type: 'rejected',
            is_read: true,
            created_at: new Date(now.getTime() - 4 * 60 * 60 * 1000),
        },
        {
            user_id: primaryUser.id,
            event_id: joinedEvent.id,
            type: 'edited',
            is_read: true,
            created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        },
        {
            user_id: primaryUser.id,
            event_id: cancelledEvent.id,
            type: 'cancelled',
            is_read: true,
            created_at: new Date(now.getTime() - 60 * 60 * 1000),
        },
        {
            user_id: primaryUser.id,
            event_id: joinedEvent.id,
            type: 'waitlist_promoted',
            is_read: true,
            created_at: new Date(now.getTime() - 5 * 60 * 60 * 1000),
        },
    );

    if (messagesToSeed.length > 0) {
        await prisma.message.createMany({ data: messagesToSeed });
    }
    if (notificationsToSeed.length > 0) {
        await prisma.notification.createMany({ data: notificationsToSeed });
    }

    // 5. Past completed events + Event Gallery Images + Read-only chat history + Ratings + Memories!
    let pastCount = 0;
    let photoCount = 0;
    let ratingCount = 0;
    let heartCount = 0;
    let commentCount = 0;
    let pastGalleryCount = 0;

    for (let i = 0; i < PAST_MEMORY_TEMPLATES.length; i++) {
        const [
            category,
            title,
            place,
            description,
            coverUrl,
            daysAgo,
            neededPeople,
            reviews,
            photos,
            comments,
        ] = PAST_MEMORY_TEMPLATES[i];

        const creator = users[(i + 1) % 15]; // amine_01 participates in several past events!
        const ends_at = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        const starts_at = new Date(ends_at.getTime() - 2 * 60 * 60 * 1000);

        const galleryUrls = [...new Set([coverUrl, ...photos.map(([url]) => url)])];

        const pastEvent = await prisma.event.create({
            data: {
                creator_id: creator.id,
                title,
                category,
                place,
                description,
                cover_image_url: galleryUrls[0],
                needed_people: neededPeople,
                starts_at,
                ends_at,
                status: 'passed',
                created_at: new Date(starts_at.getTime() - 2 * 24 * 60 * 60 * 1000),
                room: { create: {} },
                images: {
                    create: galleryUrls.map((image_url, position) => ({
                        image_url,
                        position,
                    })),
                },
            },
            include: { room: { select: { id: true } } },
        });
        pastCount++;
        pastGalleryCount += galleryUrls.length;

        // Attendees (include amine_01 on even indexes so Amine can rate & post memory photos!)
        const attendeePool = [
            ...(i % 2 === 0 && creator.id !== primaryUser.id ? [primaryUser] : []),
            users[(i + 16) % users.length],
            users[(i + 17) % users.length],
            users[(i + 18) % users.length],
            users[(i + 19) % users.length],
        ].filter((u, idx, arr) => u.id !== creator.id && arr.findIndex((x) => x.id === u.id) === idx);

        for (const attendee of attendeePool) {
            await prisma.application.create({
                data: {
                    event_id: pastEvent.id,
                    applicant_id: attendee.id,
                    status: 'accepted',
                    created_at: starts_at,
                },
            });
            if (pastEvent.room) {
                await prisma.roomReadState.create({
                    data: { room_id: pastEvent.room.id, user_id: attendee.id },
                });
            }
        }

        // Seed brief read-only chat history on past events
        if (pastEvent.room) {
            await prisma.message.createMany({
                data: [
                    {
                        room_id: pastEvent.room.id,
                        sender_id: creator.id,
                        type: 'user',
                        content: `Thanks everyone for coming to ${title}!`,
                        created_at: new Date(ends_at.getTime() + 10 * 60 * 1000),
                    },
                    {
                        room_id: pastEvent.room.id,
                        sender_id: attendeePool[0]?.id ?? creator.id,
                        type: 'user',
                        content: 'Had a blast — already added my photos to Memories!',
                        created_at: new Date(ends_at.getTime() + 25 * 60 * 1000),
                    },
                ],
            });
        }

        // Ratings (skip amine_01 on i === 0 so Amine still has an open 7-day rating prompt!)
        const raters = attendeePool.filter((u) => !(i === 0 && u.id === primaryUser.id));
        for (let r = 0; r < Math.min(reviews.length, raters.length); r++) {
            const [score, comment] = reviews[r];
            await prisma.rating.create({
                data: {
                    event_id: pastEvent.id,
                    rater_id: raters[r].id,
                    score,
                    comment,
                    created_at: new Date(ends_at.getTime() + (r + 1) * 60 * 60 * 1000),
                },
            });
            ratingCount++;
        }

        // Community memory photos
        for (let p = 0; p < photos.length; p++) {
            const [imageUrl, caption] = photos[p];
            const uploader = p === 0 ? creator : (attendeePool[p - 1] ?? creator);
            await prisma.memoryPhoto.create({
                data: {
                    id: crypto.randomUUID(),
                    event_id: pastEvent.id,
                    uploader_id: uploader.id,
                    image_url: imageUrl,
                    caption,
                    created_at: new Date(ends_at.getTime() + (p + 2) * 60 * 60 * 1000),
                },
            });
            photoCount++;
        }

        // Memory hearts (kept clear of amine_01 so toggling hearts works immediately)
        const heartUsers = users.slice(5, 11 + ((i * 3) % 8));
        for (const hUser of heartUsers) {
            await prisma.memoryHeart.create({
                data: {
                    event_id: pastEvent.id,
                    user_id: hUser.id,
                    created_at: new Date(ends_at.getTime() + 3 * 60 * 60 * 1000),
                },
            });
            heartCount++;
        }

        // Memory comments
        for (let c = 0; c < comments.length; c++) {
            const author = attendeePool[c % attendeePool.length] ?? users[(i + 8) % users.length];
            await prisma.memoryComment.create({
                data: {
                    id: crypto.randomUUID(),
                    event_id: pastEvent.id,
                    author_id: author.id,
                    content: comments[c],
                    created_at: new Date(ends_at.getTime() + (c + 4) * 60 * 60 * 1000),
                },
            });
            commentCount++;
        }
    }

    console.log(
        `Created ${pastCount} past events (${pastGalleryCount} gallery images) with ${ratingCount} ratings, ${photoCount} memory photos, ${heartCount} hearts, and ${commentCount} comments.`,
    );

    // 6. Seed new community features (Waitlist, Saved Events, DMs, Group Polls, Host Reputation, Reports)

    // 6a. Waitlist entries on the locked event (Board Games & Catan Night, 3/3 full)
    await prisma.waitlistEntry.createMany({
        data: [
            {
                id: crypto.randomUUID(),
                event_id: lockedEvent.id,
                user_id: users[43].id,
                created_at: new Date(now.getTime() - 25 * 60 * 1000),
            },
            {
                id: crypto.randomUUID(),
                event_id: lockedEvent.id,
                user_id: primaryUser.id,
                created_at: new Date(now.getTime() - 10 * 60 * 1000),
            },
        ],
        skipDuplicates: true,
    });

    // 6b. Saved / bookmarked events
    await prisma.savedEvent.createMany({
        data: [
            { event_id: upcomingEvents[4].id, user_id: primaryUser.id, created_at: new Date(now.getTime() - 6 * 60 * 60 * 1000) },
            { event_id: upcomingEvents[6].id, user_id: primaryUser.id, created_at: new Date(now.getTime() - 4 * 60 * 60 * 1000) },
            { event_id: upcomingEvents[12].id, user_id: primaryUser.id, created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000) },
            { event_id: primaryEvent.id, user_id: freshUser.id, created_at: new Date(now.getTime() - 60 * 60 * 1000) },
        ],
        skipDuplicates: true,
    });

    // 6c. Direct messages (1-on-1 friend chats)
    const dmPairs = [
        [
            primaryUser,
            users[1], // Yasmine
            [
                [users[1], 'Hey Amine! Are you still hosting the 5v5 tomorrow?'],
                [primaryUser, 'Yes! Pitch B at 18:00 — feel free to bring a friend.'],
                [users[1], 'Awesome, also see you at Sunset Padel!'],
            ],
        ],
        [
            primaryUser,
            users[2], // Omar
            [
                [users[2], 'Down for a quick chess blitz before class?'],
                [primaryUser, 'For sure, meeting at the Student Center at 13:30.'],
            ],
        ],
        [
            primaryUser,
            freshUser,
            [
                [freshUser, 'Hey! Just joined AfterClass — any fun events this week?'],
                [primaryUser, 'Welcome! Check out the football match or padel doubles on Explore.'],
            ],
        ],
    ];

    let dmCount = 0;
    for (const [u1, u2, thread] of dmPairs) {
        const [user_a_id, user_b_id] = u1.id < u2.id ? [u1.id, u2.id] : [u2.id, u1.id];
        const conv = await prisma.directConversation.upsert({
            where: { user_a_id_user_b_id: { user_a_id, user_b_id } },
            update: {},
            create: { user_a_id, user_b_id, updated_at: now },
        });
        for (let m = 0; m < thread.length; m++) {
            const [sender, content] = thread[m];
            await prisma.directMessage.create({
                data: {
                    conversation_id: conv.id,
                    sender_id: sender.id,
                    content,
                    created_at: new Date(now.getTime() - (thread.length - m) * 18 * 60 * 1000),
                },
            });
            dmCount++;
        }
        await prisma.directConversation.update({
            where: { id: conv.id },
            data: { updated_at: new Date(now.getTime() - 18 * 60 * 1000) },
        });
    }

    // 6d. Group chat polls inside primaryEvent and joinedEvent
    const poll1 = await prisma.chatPoll.create({
        data: {
            id: crypto.randomUUID(),
            room_id: primaryEvent.room.id,
            creator_id: primaryUser.id,
            question: 'Which pitch should we book for kickoff?',
            created_at: new Date(now.getTime() - 55 * 60 * 1000),
            options: {
                create: [
                    { id: crypto.randomUUID(), label: 'Pitch A (Main)', position: 0 },
                    { id: crypto.randomUUID(), label: 'Pitch B (North)', position: 1 },
                    { id: crypto.randomUUID(), label: 'Indoor Court', position: 2 },
                ],
            },
        },
        include: { options: { orderBy: { position: 'asc' } } },
    });
    await prisma.chatPollVote.createMany({
        data: [
            { poll_id: poll1.id, option_id: poll1.options[1].id, user_id: primaryAccepted[0].id },
            { poll_id: poll1.id, option_id: poll1.options[1].id, user_id: primaryAccepted[1].id },
            { poll_id: poll1.id, option_id: poll1.options[0].id, user_id: primaryAccepted[2].id },
        ],
        skipDuplicates: true,
    });

    const poll2 = await prisma.chatPoll.create({
        data: {
            id: crypto.randomUUID(),
            room_id: primaryEvent.room.id,
            creator_id: primaryAccepted[0].id,
            question: 'Should we grab coffee/juice after the match?',
            created_at: new Date(now.getTime() - 30 * 60 * 1000),
            options: {
                create: [
                    { id: crypto.randomUUID(), label: 'Yes, cafeteria terrace', position: 0 },
                    { id: crypto.randomUUID(), label: 'Maybe next time', position: 1 },
                ],
            },
        },
        include: { options: { orderBy: { position: 'asc' } } },
    });
    await prisma.chatPollVote.createMany({
        data: [
            { poll_id: poll2.id, option_id: poll2.options[0].id, user_id: primaryUser.id },
            { poll_id: poll2.id, option_id: poll2.options[0].id, user_id: primaryAccepted[0].id },
        ],
        skipDuplicates: true,
    });

    const padelPoll = await prisma.chatPoll.create({
        data: {
            id: crypto.randomUUID(),
            room_id: joinedEvent.room.id,
            creator_id: joinedEvent.creator_id,
            question: 'Format for our padel doubles?',
            created_at: new Date(now.getTime() - 40 * 60 * 1000),
            options: {
                create: [
                    { id: crypto.randomUUID(), label: 'King of the court', position: 0 },
                    { id: crypto.randomUUID(), label: 'Fixed pairs tournament', position: 1 },
                ],
            },
        },
        include: { options: { orderBy: { position: 'asc' } } },
    });
    await prisma.chatPollVote.createMany({
        data: [
            { poll_id: padelPoll.id, option_id: padelPoll.options[0].id, user_id: joinedEvent.creator_id },
        ],
        skipDuplicates: true,
    });

    // 6e. One past event hosted by primaryUser (gives amine_01 real host ratings & "Top Host" badge!)
    const hostedPastEnd = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
    const hostedPastStart = new Date(hostedPastEnd.getTime() - 2 * 60 * 60 * 1000);
    const hostedPastEvent = await prisma.event.create({
        data: {
            creator_id: primaryUser.id,
            title: 'Evening Table Tennis Cup',
            category: 'games',
            place: 'Student Center, UM6P Benguerir',
            description: 'Quick knockout ping-pong evening hosted at the Student Center lounge.',
            cover_image_url: '/events/defaults/games.png',
            needed_people: 8,
            starts_at: hostedPastStart,
            ends_at: hostedPastEnd,
            status: 'passed',
            created_at: new Date(hostedPastStart.getTime() - 2 * 24 * 60 * 60 * 1000),
            room: { create: {} },
            images: {
                create: [
                    { image_url: '/events/defaults/games.png', position: 0 },
                    { image_url: '/events/defaults/social.png', position: 1 },
                ],
            },
        },
    });
    const hostPastRaters = [users[1], users[2], users[3]];
    for (let r = 0; r < hostPastRaters.length; r++) {
        await prisma.application.create({
            data: {
                event_id: hostedPastEvent.id,
                applicant_id: hostPastRaters[r].id,
                status: 'accepted',
                created_at: hostedPastStart,
            },
        });
        await prisma.rating.create({
            data: {
                event_id: hostedPastEvent.id,
                rater_id: hostPastRaters[r].id,
                score: r === 2 ? 4 : 5,
                comment: r === 0 ? 'Super fun organizer, everything ran on time!' : 'Great tournament energy!',
                created_at: new Date(hostedPastEnd.getTime() + (r + 1) * 60 * 60 * 1000),
            },
        });
    }

    // 6f. Moderation reports for /admin -> Reports tab
    await prisma.report.createMany({
        data: [
            {
                id: crypto.randomUUID(),
                reporter_id: users[4].id,
                target_type: 'event',
                target_id: upcomingEvents[12].id,
                reason: 'Spam or misleading',
                details: 'Location details seem copied from another meetup — please double check.',
                status: 'open',
                created_at: new Date(now.getTime() - 3 * 60 * 60 * 1000),
            },
            {
                id: crypto.randomUUID(),
                reporter_id: users[6].id,
                target_type: 'user',
                target_id: users[29].id,
                reason: 'Fake account or impersonation',
                details: 'Sample open user report for moderation queue testing.',
                status: 'open',
                created_at: new Date(now.getTime() - 90 * 60 * 1000),
            },
            {
                id: crypto.randomUUID(),
                reporter_id: users[7].id,
                target_type: 'message',
                target_id: '1',
                reason: 'Other',
                details: 'Test report already resolved by admin.',
                status: 'resolved',
                reviewed_by_id: seedAdmin.id,
                created_at: new Date(now.getTime() - 24 * 60 * 60 * 1000),
                resolved_at: new Date(now.getTime() - 12 * 60 * 60 * 1000),
            },
        ],
    });

    console.log(
        `Seeded extra features: 2 waitlist entries, 4 saved events, ${dmPairs.length} DM threads (${dmCount} messages), 3 polls, 1 rated host event (Top Host badge), and 3 moderation reports.`,
    );
    console.log('\nDone! Test accounts (all use the same password):');
    console.log(`  Password:       ${DEMO_PASSWORD}`);
    console.log(`  Main demo user: ${primaryUser.email}  (Top Host w/ 4-photo event, waitlist, saved events, DMs, polls, unread chat, notifications, memories)`);
    console.log(`  Locked host:    ${users[5].email}   (creator of locked 3/3 event w/ 2 waitlisted users — test kick/withdraw promotion)`);
    console.log(`  Fresh tester:   ${freshUser.email}   (no active event/applications, has DM & saved event — ideal for Create Event & ticket Apply)`);
    console.log(`  Admin tester:   ${seedAdmin.email}   (admin dashboard + Reports moderation queue at /admin)`);
}

main()
    .catch((error) => {
        console.error('Seed failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
