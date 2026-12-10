(() => {
  const cdn = "https://www.gstatic.com/firebasejs/13.4.0/";
  const readJson = async (url, options) => {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error("Could not complete the online request.");
    return response.json();
  };
  let services;
  const connect = () => services ??= Promise.all([
    readJson("/__/firebase/init.json"),
    readJson("/firebase-settings.json"),
    import(cdn+"firebase-app.js"),
    import(cdn+"firebase-auth.js"),
    import(cdn+"firebase-firestore.js"),
  ]).then(async ([config,settings,appSdk,authSdk,dbSdk]) => {
    if (config.projectId !== settings.projectId) throw new Error("The dashboard configuration points to a different Firebase project.");
    const app = appSdk.initializeApp(config);
    const auth = authSdk.getAuth(app);
    const db = dbSdk.getFirestore(app);
    await auth.authStateReady();
    return {settings, auth, authSdk, db, dbSdk};
  }).catch(error => {
    services = undefined;
    throw error;
  });

  async function approved({auth,db,dbSdk}) {
    const user = auth.currentUser;
    if (!user) return false;
    const editor = await dbSdk.getDocFromServer(dbSdk.doc(db,"cmsEditors",user.uid));
    return editor.data()?.enabled === true;
  }

  window.razomCloudApi = async (route, options = {}) => {
    const ctx = await connect();
    const {settings, auth, authSdk, db, dbSdk} = ctx;
    const posting = options.method === "POST";
    if (route === "/api/session") return {setup:false,signedIn:await approved(ctx)};
    if (route === "/api/login") {
      const {email,password} = JSON.parse(options.body);
      try {
        await authSdk.signInWithEmailAndPassword(auth,email,password);
      } catch {
        throw new Error("Could not sign in. Check your email and password.");
      }
      if (!(await approved(ctx))) {
        await authSdk.signOut(auth);
        throw new Error("This account does not have permission to edit Razom.");
      }
      return {signedIn:true};
    }
    if (route === "/api/logout") {
      await authSdk.signOut(auth);
      return {};
    }
    if (!auth.currentUser) throw new Error("Sign in to manage content.");

    const ref = dbSdk.doc(db,"publicContent","razom");
    if (route === "/api/content" && !posting) {
      const current = (await dbSdk.getDocFromServer(ref)).data();
      return current ? {revision:current.revision,content:normalizePublishedContent(JSON.parse(current.payload))}
        : {revision:"bundled",content:structuredClone(razomContent)};
    }
    if (route === "/api/content" && posting) {
      const {revision,content} = JSON.parse(options.body);
      const payload = JSON.stringify(content);
      if (new TextEncoder().encode(payload).length > 480000) throw new Error("The content exceeds the dashboard publishing limit.");
      const nextRevision = crypto.randomUUID();
      await dbSdk.runTransaction(db,async transaction => {
        const current = await transaction.get(ref);
        if ((current.data()?.revision || "bundled") !== revision) {
          throw new Error("Another editor saved changes. Reload the dashboard before publishing.");
        }
        transaction.set(ref,{payload,revision:nextRevision});
      });
      return {revision:nextRevision};
    }
    if (route === "/api/assets" && !posting) {
      return {files:settings.images};
    }
    if (route === "/api/assets" && posting) {
      if (!settings.uploadUrl) throw new Error("ImageKit uploads have not been connected yet.");
      const file = options.body;
      const video = ["video/mp4","video/webm","video/quicktime"].includes(file.type);
      const image = ["image/png","image/jpeg","image/webp"].includes(file.type);
      if (!video && !image) throw new Error("Choose a supported image or video file.");
      const limit = video ? 100000000 : 25000000;
      if (file.size > limit) throw new Error("Choose a file smaller than " + (video ? "100 MB." : "25 MB."));
      const token = await auth.currentUser.getIdToken();
      const authorization = await readJson(settings.uploadUrl,{method:"POST",headers:{Authorization:"Bearer "+token}});
      const form = new FormData();
      for (const [key,value] of Object.entries(authorization)) form.set(key,String(value));
      form.set("file",file);
      form.set("fileName",file.name);
      form.set("folder","/razom");
      const result = await readJson("https://upload.imagekit.io/api/v1/files/upload",{method:"POST",body:form});
      if (typeof result.url !== "string" || !result.url.startsWith("https://ik.imagekit.io/")) {
        throw new Error("ImageKit did not return a valid file URL.");
      }
      return {path:result.url};
    }
    throw new Error("Unknown dashboard request.");
  };
})();
