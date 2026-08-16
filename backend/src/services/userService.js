const AppError = require("../utils/AppError");

function toSafeUser(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        is_seller: user.is_seller,
        oauth_provider: user.oauth_provider,
        two_fa_enabled: user.two_fa_enabled,
        created_at: user.created_at
    };
}

function toPublicUser(user) {
    return {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        is_seller: user.is_seller,
        created_at: user.created_at
    };
}

function pickAllowedFields(body, fields) {
    if (!body)
        throw new AppError('body is empty', 404);

    let allowedObj = {};

    for (const field of fields) {
        if (field in body)
            allowedObj[field] = body[field];
    }

    return allowedObj;
}

module.exports = { toSafeUser, toPublicUser, pickAllowedFields };