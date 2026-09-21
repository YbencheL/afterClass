const { create } = require("qrcode");
const AppError = require("../utils/AppError");

function SafeUser(user) {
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

function PublicUser(user) {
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

function gdprProfile(user) {
    return {
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        is_seller: user.is_seller,
        oauth_provider: user.oauth_provider,
        status: user.status,
        created_at: user.created_at
    }
}

function gdprProduct(product) {
    return {
        title: product.title,
        description: product.description,
        price_cents: product.price_cents,
        category: product.category,
        tags: product.tags,
        cover_image_url: product.cover_image_url,
        status: product.status,
        view_count: product.view_count,
        purchase_count: product.purchase_count,
        avg_rating: product.avg_rating,
        review_count: product.review_count,
        created_at: product.created_at
    }
}

function gdprPurchase(purchase) {
    return {
        product_id: purchase.product_id,
        product_title: purchase.product.title,
        price_paid_cents: purchase.price_paid_cents,
        purchase_provider: purchase.purchase_provider,
        status: purchase.status,
        created_at: purchase.created_at
    }
}

function gdprReviewGiven(review) {
    return {
        seller_username: review.purchase.product.seller.username,
        product_title: review.purchase.product.title,
        comment: review.comment,
        rating: review.rating,
        seller_reply: review.seller_reply,
        created_at: review.created_at
    }
}

function gdprReviewReceived(review) {
    return {
        buyer_username: review.purchase.buyer.username,
        product_title: review.purchase.product.title,
        comment: review.comment,
        rating: review.rating,
        seller_reply: review.seller_reply,
        created_at: review.created_at
    }
}

function gdprFollowing(follow) {
    return {
        seller_username: follow.seller.username
    }
}

function gdprFollowers(follow) {
    return {
        follower_username: follow.follower.username
    }
}

function gdprNotification(notification) {
    return {
        username: notification.user.username,
        notification_type: notification.type,
        notification_message: notification.message,
        read_at: notification.read_at,
        created_at: notification.created_at
    }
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

module.exports = {  SafeUser, 
                    PublicUser, 
                    pickAllowedFields, 
                    gdprProfile,
                    gdprProduct,
                    gdprPurchase,
                    gdprReviewGiven,
                    gdprReviewReceived,
                    gdprFollowing,
                    gdprFollowers,
                    gdprNotification
};