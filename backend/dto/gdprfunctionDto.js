function GdprProfile(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        oauth_provider: user.oauth_provider,
        two_fa_enabled: user.two_fa_enabled,
        created_at: user.created_at
    };
}

function GdprEvent(event) {
    return {
        id: event.id,
        title: event.title,
        category: event.category,
        place: event.place,
        needed_people: event.needed_people,
        cover_image_url: event.cover_image_url,
        description: event.description,
        status: event.status,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        created_at: event.created_at,
        updated_at: event.updated_at
    };
}

function GdprApplication(application) {
    return {
        id: application.id,
        event_id: application.event_id,
        status: application.status,
        note: application.note,
        created_at: application.created_at,
        updated_at: application.updated_at
    };
}

function GdprMessage(message) {
    return {
        id: message.id,
        room_id: message.room_id,
        content: message.content,
        created_at: message.created_at
    };
}

function GdprRating(rating) {
    return {
        id: rating.id,
        event_id: rating.event_id,
        score: rating.score,
        comment: rating.comment,
        created_at: rating.created_at
    };
}

function GdprFriend(friendship) {
    return {
        user_id: friendship.friend.id,
        username: friendship.friend.username,
        display_name: friendship.friend.display_name,
        created_at: friendship.created_at
    };
}

function GdprNotification(notification) {
    return {
        id: notification.id,
        event_id: notification.event_id,
        type: notification.type,
        is_read: notification.is_read,
        created_at: notification.created_at
    };
}

// Assembles the full export file from the already loaded rows.
function GdprExport(data) {
    return {
        exported_at: new Date().toISOString(),
        profile: GdprProfile(data.user),
        events: data.events.map(GdprEvent),
        applications: data.applications.map(GdprApplication),
        messages: data.messages.map(GdprMessage),
        ratings: data.ratings.map(GdprRating),
        friends: data.friendships.map(GdprFriend),
        notifications: data.notifications.map(GdprNotification)
    };
}

// Builds the `data` object for prisma.user.update when anonymizing.
// suffix: a random string, e.g. crypto.randomUUID().slice(0, 12)
// username is VarChar(30), so "deleted_" (8) + suffix must stay <= 30.
function GdprDeletedUserData(suffix, now) {
    return {
        username: 'deleted_' + suffix,
        email: suffix + '@deleted.local',
        display_name: 'Deleted User',
        password_hash: null,
        avatar_url: null,
        bio: null,
        oauth_provider: null,
        oauth_id: null,
        two_fa_secret: null,
        two_fa_enabled: false,
        deleted_at: now
    };
}

module.exports = {
    GdprProfile,
    GdprEvent,
    GdprApplication,
    GdprMessage,
    GdprRating,
    GdprFriend,
    GdprNotification,
    GdprExport,
    GdprDeletedUserData
};