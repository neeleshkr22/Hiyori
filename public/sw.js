self.addEventListener("push", (event) => {
  let date = "";
  try {
    date = event.data.json().date;
  } catch {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = "";
  event.waitUntil(
    self.registration.showNotification("Hiyori", {
      body: "Take a moment to fill in yesterday’s journal.",
      icon: "/icon-192.png",
      tag: "hiyori-missed-day",
      data: { date },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL("/", self.location.origin);
  const date = event.notification.data?.date;
  if (date) url.searchParams.set("reminder", date);
  event.waitUntil(self.clients.openWindow(url.href));
});
