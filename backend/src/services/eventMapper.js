import { application } from "express";
import { accepted } from "./notifService.js";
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
        created_at: event.created_at,
        creator: PublicUser(event.creator),
        room_id: event.room.id,
        accepted_count: 0,
        free_slots: event.needed_people
    };
}

export function mapListEvent(event) {
    const acceptedCount = event._count.applications;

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
        created_at: event.created_at,
        creator: PublicUser(event.creator),
        room_id: event.room?.id ?? null,
        accepted_count: acceptedCount,
        free_slots: Math.max(0,event.needed_people - acceptedCount)
    };
}

export function mapEventDetail(event, userId, myApplication) {
    const isCreator = event.creator_id === userId;
    const appliactionStatus = myApplication?.status ?? null;

    const canAccessRoom = isCreator || appliactionStatus === 'pending' ||
        appliactionStatus === 'accepted';
    
    const isPast = new Date(event.ends_at) <= new Date();

    const state = event.status === 'cancelled' ? 'cancelled' : isPast ? 'past' : event.status;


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