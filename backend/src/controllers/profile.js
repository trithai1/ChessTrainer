import { adminClient } from "../config/supabaseClient.js";


export async function getProfile(req, res) {
  const { data, error } = await req.supabase
    .from("profiles")
    .select("*")
    .eq("id", req.user.id)
    .maybeSingle();
  
  if (error) return res.sendStatus(500);

  res.json(data);
}

export async function createProfile(req, res) {
  const { username } = req.body;

  if (typeof username !== "string" || username.length < 2 || username.length > 32) {
    return res.status(400).json({ error: "Invalid username" });
  }

  const { data, error } = await adminClient
    .from("profiles")
    .insert({
      id: req.user.id,
      username,
    })
    .select()
    .single();

    if (error?.code === "23505") {
      return res.status(400).json({
        error: "Username or profile already exists",
      });
    }

    if (error) return res.sendStatus(500);

    return res.status(201).json(data);
}
