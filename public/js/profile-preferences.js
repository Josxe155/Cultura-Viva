const keyFor = (uid) => "cv-preferencias-compromisos:" + uid;

export function commitmentPreferences(uid) {
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(uid)));
    const name = value?.name === true;
    return { name, photo: name && value?.photo === true };
  } catch {
    return { name: false, photo: false };
  }
}

export function saveCommitmentPreferences(uid, name, photo) {
  localStorage.setItem(keyFor(uid), JSON.stringify({ name, photo: name && photo }));
}
