import { createUserClient } from "../config/supabaseClient.js";


export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const supabase = createUserClient(token);

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return res.status(401).json({ error: "Invalid token" });
  }

  req.user = user;
  req.supabase = supabase;

  next();
}
