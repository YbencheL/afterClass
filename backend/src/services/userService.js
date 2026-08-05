function toSafeUser(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        is_seller: user.is_seller,
        two_fa_enabled: user.two_fa_enabled,
        created_at: user.created_at
    };
}

module.exports = toSafeUser;