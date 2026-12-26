ALTER TABLE "suggestions" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "suggestions" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "friend_bets" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "friend_bets" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "suggestions_read" ON "suggestions" FOR SELECT USING ("from_id" = current_setting('app.user_id', true) OR "to_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "suggestions_insert" ON "suggestions" FOR INSERT WITH CHECK ("from_id" = current_setting('app.user_id', true) AND EXISTS (SELECT 1 FROM "friendships" f WHERE f."status" = 'accettata' AND ((f."requester_id" = current_setting('app.user_id', true) AND f."addressee_id" = "suggestions"."to_id") OR (f."addressee_id" = current_setting('app.user_id', true) AND f."requester_id" = "suggestions"."to_id"))));
--> statement-breakpoint
CREATE POLICY "suggestions_update" ON "suggestions" FOR UPDATE USING ("from_id" = current_setting('app.user_id', true) OR "to_id" = current_setting('app.user_id', true)) WITH CHECK ("from_id" = current_setting('app.user_id', true) OR "to_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "suggestions_delete" ON "suggestions" FOR DELETE USING ("from_id" = current_setting('app.user_id', true) OR "to_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "friend_bets_read" ON "friend_bets" FOR SELECT USING ("bettor_id" = current_setting('app.user_id', true) OR ("target_id" = current_setting('app.user_id', true) AND EXISTS (SELECT 1 FROM "shelf" s WHERE s."user_id" = "friend_bets"."target_id" AND s."book_id" = "friend_bets"."book_id" AND s."score" IS NOT NULL)));
--> statement-breakpoint
CREATE POLICY "friend_bets_insert" ON "friend_bets" FOR INSERT WITH CHECK ("bettor_id" = current_setting('app.user_id', true) AND EXISTS (SELECT 1 FROM "friendships" f WHERE f."status" = 'accettata' AND ((f."requester_id" = current_setting('app.user_id', true) AND f."addressee_id" = "friend_bets"."target_id") OR (f."addressee_id" = current_setting('app.user_id', true) AND f."requester_id" = "friend_bets"."target_id"))) AND EXISTS (SELECT 1 FROM "shelf" s WHERE s."user_id" = "friend_bets"."target_id" AND s."book_id" = "friend_bets"."book_id" AND s."status" = 'in_lettura' AND s."score" IS NULL));
