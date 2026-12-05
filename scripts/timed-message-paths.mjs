// Include the most recent due release so every deployment verifies the PHP
// handler on the production host, even when no future article is in the queue.
export function timedMessagePaths(entries, buildTime) {
  const due = entries.filter(entry => entry.data.date <= buildTime);
  const latestDue = Math.max(...due.map(entry => entry.data.date.getTime()));
  return entries.filter(entry => entry.data.date.getTime() >= latestDue).map(entry => ({
    params: { slug: `_scheduled/${Math.ceil(entry.data.date.getTime() / 1000)}/${entry.slug}` },
    props: { entry },
  }));
}
