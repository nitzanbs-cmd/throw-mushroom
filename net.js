// חיבור בין טלפונים דרך שני שרתי MQTT ציבוריים במקביל (כמו במשחק של בטי).
// עוברים בהם רק השמות שהוקלדו, מצב המשחק וההקשות.
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

function openRoom(code, me, on) {
  const base = 'fungi-race-q4m9-v1/' + code + '/', mine = base + 'p/' + me.id, links = [];
  let last = null, closed = false;
  const hello = () => JSON.stringify({ name: me.name, at: me.at, g: me.g });
  BROKERS.forEach((url, b) => {
    const c = mqtt.connect(url, {
      clientId: 'fr' + Math.random().toString(36).slice(2, 14),
      keepalive: 20, reconnectPeriod: 2500, connectTimeout: 8000, clean: true,
      will: { topic: mine, payload: '', retain: true, qos: 1 },
    });
    links.push(c);
    c.on('connect', () => {
      c.subscribe(base + '#', { qos: 1 });
      c.publish(mine, hello(), { retain: true, qos: 1 });
      setTimeout(() => { if (last && !closed) c.publish(base + 'state', last, { retain: true, qos: 1 }); }, 1500);
      on.status(true);
    });
    c.on('close', () => { if (closed) return; on.dropped(b); on.status(links.some(x => x.connected)); });
    c.on('error', () => {});
    c.on('message', (topic, buf) => {
      if (closed || buf.length > 20000) return;
      const t = topic.slice(base.length), s = buf.toString();
      let v = null;
      try { v = s ? JSON.parse(s) : null; } catch { return; }
      if (t.startsWith('p/')) {
        const id = t.slice(2);
        if (id === me.id && !v) return void c.publish(mine, hello(), { retain: true, qos: 1 });
        on.person(b, id, v && { name: String(v.name || '').slice(0, 16) || T('אורח', 'Guest'), at: +v.at || 0, g: v.g === 'f' || v.g === 'm' ? v.g : '' });
      } else if (t === 'state' && v) on.state(v);
      else if (t.startsWith('a/') && v) on.action(t.slice(2), v);
    });
  });
  return {
    send(state) { last = JSON.stringify(state); links.forEach(c => c.publish(base + 'state', last, { retain: true, qos: 1 })); },
    keep(state) { last = JSON.stringify(state); },
    act(a) { links.forEach(c => c.publish(base + 'a/' + me.id, JSON.stringify(a), { qos: 1 })); },
    close() {
      closed = true;
      links.forEach(c => { if (c.connected) c.publish(mine, '', { retain: true, qos: 1 }, () => c.end()); else c.end(true); });
    },
  };
}
