ALTER TABLE friendships
  ADD CONSTRAINT chk_friendship_different_users CHECK (user_id <> friend_id);

ALTER TABLE events
  ADD CONSTRAINT chk_event_needed_people CHECK (needed_people >= 1);

ALTER TABLE events
  ADD CONSTRAINT chk_event_times CHECK (ends_at > starts_at);

ALTER TABLE ratings
  ADD CONSTRAINT chk_rating_score_range CHECK (score BETWEEN 1 AND 5);