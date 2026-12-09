// Deploy this endpoint separately from Firebase Hosting. Keep IMAGEKIT_PRIVATE_KEY as a Worker secret.
export default {
  async fetch(request, env) {
    if (!env.ALLOWED_ORIGINS || !env.FIREBASE_PROJECT_ID || !env.IMAGEKIT_PRIVATE_KEY || !env.IMAGEKIT_PUBLIC_KEY) {
      return new Response("Uploads are unavailable.",{status:503});
    }
    const origin = request.headers.get("Origin");
    if (!env.ALLOWED_ORIGINS.split(",").map(item=>item.trim()).includes(origin)) {
      return new Response(null,{status:403});
    }
    const headers = {
      "Access-Control-Allow-Origin":origin,
      "Access-Control-Allow-Headers":"Authorization",
      "Access-Control-Allow-Methods":"POST, OPTIONS",
      "Cache-Control":"no-store",
      "Vary":"Origin",
    };
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return new Response(null,{status:405,headers});
    try {
      const authorization = request.headers.get("Authorization");
      const jwt = authorization?.match(/^Bearer ([a-zA-Z0-9_.-]{60,5000})$/)?.[1];
      if (!jwt) return new Response(null,{status:401,headers});
      const payload = jwt.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
      const {sub} = JSON.parse(atob(payload));
      if (typeof sub !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(sub)) return new Response(null,{status:401,headers});
      // Firestore validates the token and returns only the signed-in user's editor record.
      const editor = await fetch("https://firestore.googleapis.com/v1/projects/" +
        encodeURIComponent(env.FIREBASE_PROJECT_ID) + "/databases/(default)/documents/cmsEditors/" +
        encodeURIComponent(sub),{headers:{Authorization:authorization}});
      if (!editor.ok || (await editor.json()).fields?.enabled?.booleanValue !== true) {
        return new Response(null,{status:403,headers});
      }
      const encoder = new TextEncoder();
      const token = crypto.randomUUID();
      const expire = Math.floor(Date.now()/1000)+120;
      const key = await crypto.subtle.importKey("raw",encoder.encode(env.IMAGEKIT_PRIVATE_KEY),{name:"HMAC",hash:"SHA-1"},false,["sign"]);
      const bytes = await crypto.subtle.sign("HMAC",key,encoder.encode(token+expire));
      const signature = Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");
      return Response.json({token,expire,signature,publicKey:env.IMAGEKIT_PUBLIC_KEY},{headers});
    } catch {
      return new Response("Could not authorize the upload.",{status:400,headers});
    }
  },
};
