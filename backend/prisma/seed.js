// backend/prisma/seed.js
import '../src/db.js';
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import prisma from '../src/db.js';

const DEMO_PASSWORD = 'Password123!';
const EMAIL_DOMAIN = 'seed.local';

const NAMES = [
    'Amine', 'Yasmine', 'Omar', 'Salma', 'Youssef', 'Khadija', 'Hamza', 'Imane',
    'Mehdi', 'Zineb', 'Anas', 'Hajar', 'Ilyas', 'Sara', 'Reda', 'Meryem',
    'Bilal', 'Nada', 'Zakaria', 'Aya', 'Ayoub', 'Lina', 'Soufiane', 'Rania',
    'Walid', 'Fatima', 'Karim', 'Houda', 'Adam', 'Ghita', 'Tarik', 'Soukaina',
    'Hicham', 'Nour', 'Idriss', 'Kenza', 'Marouane', 'Siham', 'Yahya', 'Dounia',
];

const BIOS = [
    'CS student at 1337 Benguerir. Always down for 5v5 football or a late-night hackathon.',
    'Love morning runs, coffee talks at the Student Center, and outdoor campus events.',
    'EMINES student into chess, strategy board games, and padel matches.',
    'Photography & sunset walk enthusiast exploring Green City Park.',
    'Working on AI & web projects — let us grab a study session at the Learning Center!',
    'Music, open mic nights, and weekend cooking hangouts with campus friends.',
];

// [category, title, place, description, needed_people]
const UPCOMING_TEMPLATES = [
    ['sports', 'Friendly 5v5 Football Match', 'Main Football Field & Track, UM6P Benguerir', 'Casual 5v5 evening match on pitch B. All skill levels welcome, bibs provided!', 10],
    ['sports', 'Sunset Padel Doubles', 'Sports Complex & Padel Courts, UM6P Benguerir', 'Friendly rotating doubles at the UM6P padel courts. Extra rackets available.', 4],
    ['sports', 'Morning 5K Campus Run', 'Main Football Field & Track, UM6P Benguerir', 'Easy conversational pace around the track and Green City Park.', 12],
    ['sports', 'Basketball 3v3 Pickup', 'Sports Complex & Padel Courts, UM6P Benguerir', 'Fast-paced 3v3 games right after classes.', 9],
    ['games', 'Campus Chess Evening', 'Student Center, UM6P Benguerir', 'Rapid & blitz friendly games at the Student Center lounge. Boards provided!', 8],
    ['games', 'Board Games & Catan Night', 'Student Residences, UM6P Benguerir', 'Catan, Codenames, Uno and tea in the residence common lounge.', 10],
    ['games', 'EA FC Knockout Tournament', 'Student Center, UM6P Benguerir', '16-player bracket at the Student Center gaming corner.', 16],
    ['education', 'Algorithms & Graph Theory Prep', 'Learning Center & Library, UM6P Benguerir', 'Working through BFS/DFS and dynamic programming problems together.', 8],
    ['education', 'Linear Algebra Revision Jam', 'Learning Center & Library, UM6P Benguerir', 'Solving past exam papers in study room 3.', 10],
    ['education', 'English & Darija Speaking Club', 'Cafeteria & Coffee Lounge, UM6P Benguerir', 'Relaxed language practice over coffee on the cafeteria terrace.', 12],
    ['education', 'AI Research Paper Reading', 'StartGate Innovation Hub, UM6P Benguerir', 'Weekly discussion on LLM agents and practical architectures.', 10],
    ['social', 'Coffee & Catch-up', 'Cafeteria & Coffee Lounge, UM6P Benguerir', 'Take a break between sessions and meet new people over coffee.', 8],
    ['social', 'Outdoor Cinema Night', 'ABS & Auditorium, UM6P Benguerir', 'We vote on the movie at 19:30 and watch together with popcorn.', 25],
    ['social', 'Freshers Welcome Meetup', 'Student Center, UM6P Benguerir', 'Say hi, swap tips about Benguerir campus, and make friends.', 18],
    ['social', 'Picnic on the Green Lawn', 'Green City Park, Benguerir', 'Bring snacks or drinks to share on the park grass.', 14],
    ['arts', 'Campus Sketching & Watercolors', 'ABS & Auditorium, UM6P Benguerir', 'Bring a sketchbook or borrow pencils — chill creative hour.', 10],
    ['arts', 'Acoustic Open Mic Night', 'Student Center, UM6P Benguerir', 'Guitars, poetry, singing, or just cheering in the crowd!', 20],
    ['arts', 'Golden Hour Photography Walk', 'UM6P Main Gate, Avenue Mohammed VI', 'Walking from Main Gate through the Pergola for golden hour shots.', 8],
    ['outdoors', 'Sunset Walk Group', 'Green City Park, Benguerir', 'Relaxed evening walk through the park trails and lakes.', 10],
    ['outdoors', 'Green City Cycling Loop', 'North Gate, UM6P Benguerir', '12 km loop around Benguerir Green City. Bring your own bike.', 12],
    ['outdoors', 'Stargazing & Astronomy Night', 'Green City Park, Benguerir', 'Telescope setup away from campus lights — bring a warm jacket!', 16],
    ['technology', 'Late Night Build & Hack Session', '1337 Coding School, UM6P Benguerir', 'Bring your side project and build alongside fellow devs.', 14],
    ['technology', 'Full-Stack React + Prisma Workshop', '1337 Coding School, UM6P Benguerir', 'Hands-on mini app sprint from schema to UI.', 15],
    ['technology', 'Startup Pitch Feedback Circle', 'StartGate Innovation Hub, UM6P Benguerir', 'Practice 3-minute pitches and get constructive peer feedback.', 12],
    ['other', 'Community Cooking Night', 'Student Residences, UM6P Benguerir', 'Tagine and dessert together in the shared residence kitchen.', 8],
    ['other', 'Book Swap & Coffee', 'Learning Center & Library, UM6P Benguerir', 'Bring a book you finished and swap it for something new.', 12],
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

    // 1. Create 40 campus users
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
                created_at: new Date(now.getTime() - (30 - (i % 20)) * 24 * 60 * 60 * 1000),
            },
        });
        users.push(user);
    }
    console.log(`Created ${users.length} users`);

    // 2. Friendships (rich friend network across users)
    const friendships = [];
    for (let i = 0; i < users.length; i++) {
        for (let offset = 1; offset <= 10; offset++) {
            const target = users[(i + offset) % users.length];
            friendships.push({ user_id: users[i].id, friend_id: target.id, created_at: now });
            friendships.push({ user_id: target.id, friend_id: users[i].id, created_at: now });
        }
    }
    await prisma.friendship.createMany({ data: friendships, skipDuplicates: true });
    console.log(`Created friend network`);

    // 3. Upcoming events:
    //    - users[0] (amine_01) creates UPCOMING_TEMPLATES[0] (open, editable, with accepted + pending requests!)
    //    - users[1..25] create upcoming events across UM6P landmarks (creating both single pins and area clusters on Map!)
    const upcomingEvents = [];
    for (let i = 0; i < UPCOMING_TEMPLATES.length; i++) {
        const [category, title, place, description, neededPeople] = UPCOMING_TEMPLATES[i];
        const creator = users[i];
        const starts_at = futureStart(i);
        const ends_at = new Date(starts_at.getTime() + 2 * 60 * 60 * 1000);

        const event = await prisma.event.create({
            data: {
                creator_id: creator.id,
                title,
                category,
                place,
                description,
                cover_image_url: `/events/defaults/${category === 'arts' ? 'art' : category === 'other' ? 'others' : category}.png`,
                needed_people: neededPeople,
                starts_at,
                ends_at,
                status: 'open',
                room: { create: {} },
            },
            include: { room: { select: { id: true } } },
        });
        upcomingEvents.push(event);
    }
    console.log(`Created ${upcomingEvents.length} upcoming events`);

    // 4. Applications & Group Chat messages on upcoming events:
    //    Give users[26..39] active accepted/pending applications spread across upcomingEvents
    //    so Explore shows overlapping participant avatars (1/10, 2/4, etc.) & My Events / Chat are active!
    const remainingApplicants = users.slice(UPCOMING_TEMPLATES.length);
    const messagesToSeed = [];
    const notificationsToSeed = [];

    for (let i = 0; i < remainingApplicants.length; i++) {
        const applicant = remainingApplicants[i];
        const targetEvent = upcomingEvents[i % 7]; // cluster participants on first 7 events so avatars show nicely
        const status = i % 4 === 3 ? 'pending' : 'accepted';

        await prisma.application.create({
            data: {
                event_id: targetEvent.id,
                applicant_id: applicant.id,
                status,
                created_at: now,
            },
        });

        if (status === 'accepted' && targetEvent.room) {
            await prisma.roomReadState.create({
                data: { room_id: targetEvent.room.id, user_id: applicant.id },
            });
            messagesToSeed.push({
                room_id: targetEvent.room.id,
                sender_id: applicant.id,
                type: 'user',
                content: `Hey everyone! Excited for ${targetEvent.title} at ${targetEvent.place.split(',')[0]}.`,
                created_at: new Date(now.getTime() - (10 - i) * 60 * 1000),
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

    // Add a pending request to amine_01's event (upcomingEvents[0]) from user[39] if not already
    // and give amine_01 (users[0]) a second non-overlapping joined event?
    // Note: amine_01 already created upcomingEvents[0]; let's also ensure upcomingEvents[0] has chat + pending requests!
    if (upcomingEvents[0].room) {
        messagesToSeed.push({
            room_id: upcomingEvents[0].room.id,
            sender_id: users[0].id,
            type: 'user',
            content: 'Welcome to the group chat! Meet 10 mins before kickoff near the main bleachers.',
            created_at: new Date(now.getTime() - 25 * 60 * 1000),
        });
    }

    if (messagesToSeed.length > 0) {
        await prisma.message.createMany({ data: messagesToSeed });
    }
    if (notificationsToSeed.length > 0) {
        await prisma.notification.createMany({ data: notificationsToSeed });
    }

    // 5. Past completed events + Ratings + Community Memory Photos + Hearts + Comments!
    let pastCount = 0;
    let photoCount = 0;
    let ratingCount = 0;
    let heartCount = 0;
    let commentCount = 0;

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

        const creator = users[(i + 1) % 15]; // amine_01 (users[0]) participates in several past events!
        const ends_at = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        const starts_at = new Date(ends_at.getTime() - 2 * 60 * 60 * 1000);

        const pastEvent = await prisma.event.create({
            data: {
                creator_id: creator.id,
                title,
                category,
                place,
                description,
                cover_image_url: coverUrl,
                needed_people: neededPeople,
                starts_at,
                ends_at,
                status: 'passed',
                created_at: new Date(starts_at.getTime() - 2 * 24 * 60 * 60 * 1000),
                room: { create: {} },
            },
            include: { room: { select: { id: true } } },
        });
        pastCount++;

        // Attendees for this past event (always include users[0] on even indexes so Amine can rate & post photos!)
        const attendeePool = [
            ...(i % 2 === 0 && creator.id !== users[0].id ? [users[0]] : []),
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

        // Ratings (skip users[0] on i === 0 so Amine still has an open 7-day rating prompt!)
        const raters = attendeePool.filter((u) => !(i === 0 && u.id === users[0].id));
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

        // Memory hearts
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
        `Created ${pastCount} past events with ${ratingCount} ratings, ${photoCount} memory photos, ${heartCount} hearts, and ${commentCount} comments.`,
    );
    console.log(`\nDone! Log in with:`);
    console.log(`  Email:    ${users[0].email}`);
    console.log(`  Password: ${DEMO_PASSWORD}`);
    console.log(`(Or any other seed user like ${users[1].email} / ${users[26].email})`);
}

main()
    .catch((error) => {
        console.error('Seed failed:', error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
