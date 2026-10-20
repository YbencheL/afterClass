import AppError from "../utils/AppError.js";

export const SafeUser = function(user) {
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

export const PublicUser = function(user) {
    return {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        created_at: user.created_at
    };
}

export const pickAllowedFields = function(body, fields) {
    if (!body)
        throw new AppError('body is empty', 404);

    let allowedObj = {};

    for (const field of fields) {
        if (field in body)
            allowedObj[field] = body[field];
    }

    return allowedObj;
}