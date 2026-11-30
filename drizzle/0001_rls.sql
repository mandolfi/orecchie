-- Row-level security: ogni sessione vede solo le righe dell'utente impostato con
-- set_config('app.user_id', <id>, true). FORCE vale anche per il proprietario delle tabelle.
-- Gli amici (amicizia accettata, profilo non privato) possono LEGGERE lo scaffale.

ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "profiles" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "shelf" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "shelf" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "recommendations" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "recommendations" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "friendships" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "friendships" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "profiles_read" ON "profiles" FOR SELECT USING (true);
--> statement-breakpoint
CREATE POLICY "profiles_insert" ON "profiles" FOR INSERT WITH CHECK ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "profiles_update" ON "profiles" FOR UPDATE USING ("user_id" = current_setting('app.user_id', true)) WITH CHECK ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "profiles_delete" ON "profiles" FOR DELETE USING ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "friendships_read" ON "friendships" FOR SELECT USING ("requester_id" = current_setting('app.user_id', true) OR "addressee_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "friendships_insert" ON "friendships" FOR INSERT WITH CHECK ("requester_id" = current_setting('app.user_id', true) AND "status" = 'in_attesa');
--> statement-breakpoint
CREATE POLICY "friendships_accept" ON "friendships" FOR UPDATE USING ("addressee_id" = current_setting('app.user_id', true)) WITH CHECK ("addressee_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "friendships_delete" ON "friendships" FOR DELETE USING ("requester_id" = current_setting('app.user_id', true) OR "addressee_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "shelf_read" ON "shelf" FOR SELECT USING ("user_id" = current_setting('app.user_id', true) OR (EXISTS (SELECT 1 FROM "friendships" f WHERE f."status" = 'accettata' AND ((f."requester_id" = current_setting('app.user_id', true) AND f."addressee_id" = "shelf"."user_id") OR (f."addressee_id" = current_setting('app.user_id', true) AND f."requester_id" = "shelf"."user_id"))) AND EXISTS (SELECT 1 FROM "profiles" p WHERE p."user_id" = "shelf"."user_id" AND p."visibility" = 'amici')));
--> statement-breakpoint
CREATE POLICY "shelf_insert" ON "shelf" FOR INSERT WITH CHECK ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "shelf_update" ON "shelf" FOR UPDATE USING ("user_id" = current_setting('app.user_id', true)) WITH CHECK ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "shelf_delete" ON "shelf" FOR DELETE USING ("user_id" = current_setting('app.user_id', true));
--> statement-breakpoint
CREATE POLICY "recommendations_owner" ON "recommendations" USING ("user_id" = current_setting('app.user_id', true)) WITH CHECK ("user_id" = current_setting('app.user_id', true));
