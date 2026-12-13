-- A channel's own character limit, when it is higher than its network's (an X account with Premium can post up to
-- 25,000 characters). Null means the network's limit. Set when the channel is connected or reconnected. Safe to run twice.
alter table public.channels add column if not exists text_limit integer check (text_limit is null or (text_limit > 0 and text_limit <= 100000));
