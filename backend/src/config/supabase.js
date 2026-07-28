import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.SUPABASE_URL?.trim();

const supabaseSecretKey =
  process.env.SUPABASE_SECRET_KEY?.trim();

if (!supabaseUrl) {
  throw new Error(
    "SUPABASE_URL não encontrada no arquivo .env."
  );
}

if (!supabaseSecretKey) {
  throw new Error(
    "SUPABASE_SECRET_KEY não encontrada no arquivo .env."
  );
}

if (!supabaseUrl.startsWith("https://")) {
  throw new Error(
    "SUPABASE_URL inválida."
  );
}

if (!supabaseSecretKey.startsWith("sb_secret_")) {
  throw new Error(
    "A chave do Supabase não é uma Secret Key. Copie a chave sb_secret_ em Project Settings → API Keys → Secret keys."
  );
}

console.log(
  "[Supabase] Projeto:",
  new URL(supabaseUrl).hostname
);

console.log(
  "[Supabase] Chave carregada:",
  "sb_secret_... correta"
);

const supabase = createClient(
  supabaseUrl.replace(/\/+$/, ""),
  supabaseSecretKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },

    global: {
      headers: {
        "X-Client-Info":
          "ml-publicidade-backend",
      },
    },
  }
);

export default supabase;