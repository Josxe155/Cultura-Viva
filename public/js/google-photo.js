export function supportedPhoto(url) {
  return typeof url === "string" && url.length <= 2048
    && /^https:\/\/([a-zA-Z0-9-]+\.)*googleusercontent\.com\/[^\s]+$/.test(url);
}

export function googlePhoto(user) {
  const google = user.providerData?.find(({ providerId }) => providerId === "google.com");
  return [google?.photoURL, user.photoURL].find(supportedPhoto) || "";
}

export function googleAvatar(name, url, { lazy = false } = {}) {
  const avatar = document.createElement("span");
  avatar.className = "cv-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = (name || "CV").trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toUpperCase() || "CV";
  if (supportedPhoto(url)) {
    const photo = new Image();
    photo.alt = "";
    photo.loading = lazy ? "lazy" : "eager";
    photo.decoding = "async";
    photo.referrerPolicy = "no-referrer";
    photo.onload = () => photo.classList.add("cv-photo-ready");
    photo.onerror = () => photo.remove();
    avatar.append(photo);
    photo.src = url;
  }
  return avatar;
}
