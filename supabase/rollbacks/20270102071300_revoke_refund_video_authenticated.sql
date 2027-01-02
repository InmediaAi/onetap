-- Rollback for 20270102071300_revoke_refund_video_authenticated.sql

grant execute on function public.refund_video(text) to authenticated, service_role;
