(() => {
  const scripts = document.currentScript.dataset.pageScripts.split(" ");
  async function loadContent() {
    const signal = AbortSignal.timeout(2500);
    try {
      const settings = await fetch("/firebase-settings.json",{signal});
      const {projectId} = await settings.json();
      const response = await fetch("https://firestore.googleapis.com/v1/projects/" +
        encodeURIComponent(projectId) + "/databases/(default)/documents/publicContent/razom",{signal});
      if (!response.ok) return;
      const document = await response.json();
      const content = normalizePublishedContent(JSON.parse(document.fields.payload.stringValue));
      if (Object.keys(razomContent).every(key=>content[key] && typeof content[key] === "object")) {
        for (const key of Object.keys(razomContent)) razomContent[key] = content[key];
      }
    } catch (error) {
      console.warn("Using the bundled Razom website copy.",error);
    }
  }
  loadContent().then(() => {
    for (const source of scripts) {
      const script = document.createElement("script");
      script.async = false;
      script.src = source;
      document.head.append(script);
    }
  });
})();
