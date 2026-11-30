import { useState, useEffect } from "react";
import { subscribeThread, threadIdFor } from "./support.js";

/* True while support has sent this student something they haven't
   opened yet. Stays false if chat can't be reached. */
export function useSupportUnread(uid) {
  const [unread, setUnread] = useState({ help: false, appeal: false });

  useEffect(() => {
    if (!uid) return;
    const stops = ["help", "appeal"].map((type) => subscribeThread(
      threadIdFor(uid, type),
      (thread) => setUnread((prev) => ({ ...prev, [type]: thread?.userUnread === true })),
      () => {},
    ));
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  return unread.help || unread.appeal;
}
