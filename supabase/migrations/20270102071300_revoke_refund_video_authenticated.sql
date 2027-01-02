-- refund_video(p_source) lets any signed-in user restore quota with no proof of
-- a failed generation. After the app refunds through refund_video_reservation()
-- with the service role, revoke client EXECUTE.

revoke all on function public.refund_video(text) from public, anon, authenticated;
grant execute on function public.refund_video(text) to service_role;
