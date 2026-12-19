import { PublicUser } from "./userService.js";

export function mapCreatedEvent(event) {
    return {
        id: event.id,
        title: event.title,
        category: event.category,
        place: event.place,
        description: event.description,
        needed_people: event.needed_people,
        status: event.status,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        cover_image_url: event.cover_image_url,
        images: [],
        created_at: event.created_at,
        creator: PublicUser(event.creator),
        room_id: event.room.id,
        accepted_count: 0,
        free_slots: event.needed_people
    };
}

export function mapListEvent(event) {
    const acceptedCount = event._count.applications;

    const ratings = event.ratings ?? [];
    const ratingCount = ratings.length;

    const averageRating = ratingCount === 0
        ? null
        : Number((ratings.reduce((sum, rating) => sum + rating.score, 0) / ratingCount).toFixed(1));
    const previewMembers = Array.isArray(event.applications)
        ? event.applications
              .filter((application) => application?.applicant)
              .slice(0, 2)
              .map((application) => ({
                  id: application.applicant.id,
                  username: application.applicant.username,
                  display_name: application.applicant.display_name,
                  avatar_url: application.applicant.avatar_url
              }))
        : [];

    const galleryImages = Array.isArray(event.images) && event.images.length > 0
        ? event.images.map((image) => ({
            id: image.id,
            image_url: image.image_url,
            position: image.position
        }))
        : event.cover_image_url
            ? [{
                id: 'cover',
                image_url: event.cover_image_url,
                position: 0
            }]
            : [];

    return {
        id: event.id,
        title: event.title,
        category: event.category,
        place: event.place,
        description: event.description,
        needed_people: event.needed_people,
        status: event.status,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        cover_image_url: galleryImages[0]?.image_url ?? event.cover_image_url ?? null,
        images: galleryImages,
        created_at: event.created_at,
        creator: PublicUser(event.creator),
        accepted_count: acceptedCount,
        preview_members: previewMembers,
        free_slots: Math.max(0,event.needed_people - acceptedCount),
        average_rating: averageRating,
        rating_count: ratingCount
    };
}

export function mapEventDetail(event, userId, myApplication) {
    const isCreator = event.creator_id === userId;
    const appliactionStatus = myApplication?.status ?? null;

    const canAccessRoom = isCreator || appliactionStatus === 'accepted';
    
    const isPast = new Date(event.ends_at) <= new Date();

    const state = event.status === 'cancelled' ? 'cancelled' : isPast ? 'passed' : event.status;


    return {
        ...mapListEvent(event),

        state: state,
        is_creator: isCreator,
        my_application_status: appliactionStatus,

        room_id: canAccessRoom ? (event.room?.id ?? null) : null,

        accepted_members: event.applications.map(
            application => PublicUser(application.applicant)
        )
    };
}