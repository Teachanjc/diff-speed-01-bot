export function run(input) {
  const map = new Map();
  let nextId = 0;
  const idOf = (s, bare) => {
    let id = map.get(s);
    if (id === undefined) {
      id = nextId;
      nextId++;
      map.set(s, id);
    }
    return bare ? -id - 1 : id;
  };
  const splitLines = (text) => {
    const parts = text.split("\n");
    let count = parts.length;
    let bare = true;
    if (parts[count - 1] === "") {
      count--;
      bare = false;
    }
    const ids = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      ids[i] = idOf(parts[i], i === count - 1 && bare);
    }
    return { parts, ids, count, bare };
  };
  const a = splitLines(input.old);
  const b = splitLines(input.new);
  const an = a.count;
  const bn = b.count;
  const ai = a.ids;
  const bi = b.ids;
  let prefix = 0;
  while (prefix < an && prefix < bn && ai[prefix] === bi[prefix]) prefix++;
  let suffix = 0;
  while (suffix < an - prefix && suffix < bn - prefix && ai[an - 1 - suffix] === bi[bn - 1 - suffix]) suffix++;
  const n = an - prefix - suffix;
  const m = bn - prefix - suffix;
  const A = ai.subarray(prefix, prefix + n);
  const B = bi.subarray(prefix, prefix + m);
  const ops = [];
  if (n > 0 || m > 0) {
    let cap = 4096;
    let flat = new Int32Array((cap + 1) * (cap + 1));
    let x = 0;
    let y = 0;
    while (x < n && y < m && A[x] === B[y]) {
      x++;
      y++;
    }
    flat[0] = x;
    let dDone = -1;
    if (x >= n && y >= m) {
      dDone = 0;
    } else {
      const maxD = n + m;
      outer: for (let d = 1; d <= maxD; d++) {
        if ((d + 1) * (d + 1) > flat.length) {
          const ncap = cap * 2;
          const nf = new Int32Array((ncap + 1) * (ncap + 1));
          nf.set(flat);
          flat = nf;
          cap = ncap;
        }
        const pb = (d - 1) * (d - 1);
        const cb = d * d;
        const jj = 2 * d;
        let ad = flat[pb];
        for (let j = 0; j <= jj; j += 2) {
          const k = j - d;
          let x2 = -1;
          if (j === 0) {
            if (ad >= 0 && ad + d - 1 < m) x2 = ad;
          } else if (j === jj) {
            if (ad >= 0 && ad < n) x2 = ad + 1;
          } else {
            const rm = ad;
            ad = flat[pb + j];
            const canR = rm >= 0 && rm < n;
            const canA = ad >= 0 && ad - (k + 1) < m;
            if (canR && (!canA || rm + 1 >= ad)) x2 = rm + 1;
            else if (canA) x2 = ad;
          }
          if (x2 < 0) {
            flat[cb + j] = -1;
            continue;
          }
          let y2 = x2 - k;
          while (x2 < n && y2 < m && A[x2] === B[y2]) {
            x2++;
            y2++;
          }
          flat[cb + j] = x2;
          if (x2 >= n && y2 >= m) {
            dDone = d;
            break outer;
          }
        }
      }
    }
    const dTotal = dDone;
    if (dTotal > 0) {
      let cx = n;
      let cy = m;
      let ck = n - m;
      for (let d = dTotal; d >= 1; d--) {
        const pb = (d - 1) * (d - 1);
        const pm = d - 1;
        const km = ck - 1;
        const kp = ck + 1;
        const rm = km >= -pm && km <= pm ? flat[pb + km + pm] : -1;
        const ad = kp >= -pm && kp <= pm ? flat[pb + kp + pm] : -1;
        const canR = rm >= 0 && rm < n;
        const canA = ad >= 0 && ad - kp < m;
        let del;
        let px;
        let py;
        if (canR && (!canA || rm + 1 >= ad)) {
          del = true;
          px = rm;
          py = rm - km;
        } else {
          del = false;
          px = ad;
          py = ad - kp;
        }
        const ex = del ? px + 1 : px;
        const ey = del ? py : py + 1;
        const s = cx - ex;
        if (s > 0) ops.push([0, s]);
        ops.push([del ? 1 : 2, 1]);
        cx = px;
        cy = py;
        ck = del ? km : kp;
      }
    }
    const x0 = flat[0];
    if (x0 > 0) ops.push([0, x0]);
    ops.reverse();
  }
  const runs = [];
  for (let ri = 0; ri < ops.length; ri++) {
    const kind = ops[ri][0];
    const count = ops[ri][1];
    const last = runs[runs.length - 1];
    if (last !== undefined && last[0] === kind) last[1] += count;
    else runs.push([kind, count]);
  }
  const full = [];
  if (prefix > 0) full.push([0, prefix]);
  for (let i = 0; i < runs.length; i++) full.push(runs[i]);
  if (suffix > 0) full.push([0, suffix]);
  const changes = [];
  let o = 0;
  let p = 0;
  let deleted = 0;
  let inserted = 0;
  for (let i = 0; i < full.length; i++) {
    const kind = full[i][0];
    const count = full[i][1];
    if (kind === 0) {
      o += count;
      p += count;
      continue;
    }
    let c = changes[changes.length - 1];
    if (c === undefined || c[0] + c[2] !== o || c[1] + c[3] !== p) {
      c = [o, p, 0, 0];
      changes.push(c);
    }
    if (kind === 1) {
      c[2] += count;
      o += count;
      deleted += count;
    } else {
      c[3] += count;
      p += count;
      inserted += count;
    }
  }
  const hunks = [];
  for (let i = 0; i < changes.length; i++) {
    const c = changes[i];
    const h = hunks[hunks.length - 1];
    const prev = h !== undefined ? h[h.length - 1] : undefined;
    if (prev !== undefined && c[0] - (prev[0] + prev[2]) <= 6) h.push(c);
    else hunks.push([c]);
  }
  const out = ["makefun-diff/1 old=" + an + " new=" + bn + " hunks=" + hunks.length + " deleted=" + deleted + " inserted=" + inserted + "\n"];
  const astr = a.parts;
  const bstr = b.parts;
  const aBare = a.bare;
  const bBare = b.bare;
  for (let hi = 0; hi < hunks.length; hi++) {
    const h = hunks[hi];
    const first = h[0];
    const last = h[h.length - 1];
    const oldStart = first[0] - 3 > 0 ? first[0] - 3 : 0;
    const newStart = first[1] - (first[0] - oldStart);
    const after = 3 < an - (last[0] + last[2]) ? 3 : an - (last[0] + last[2]);
    const oldEnd = last[0] + last[2] + after;
    const newEnd = last[1] + last[3] + after;
    out.push("@ " + (oldStart + 1) + " " + (oldEnd - oldStart) + " " + (newStart + 1) + " " + (newEnd - newStart) + "\n");
    let at = oldStart;
    for (let ci = 0; ci < h.length; ci++) {
      const c = h[ci];
      for (; at < c[0]; at++) {
        out.push(at === an - 1 && aBare ? "=" + astr[at] + "\n%\n" : "=" + astr[at] + "\n");
      }
      for (let i = 0; i < c[2]; i++) {
        const li = c[0] + i;
        out.push(li === an - 1 && aBare ? "-" + astr[li] + "\n%\n" : "-" + astr[li] + "\n");
      }
      for (let i = 0; i < c[3]; i++) {
        const li = c[1] + i;
        out.push(li === bn - 1 && bBare ? "+" + bstr[li] + "\n%\n" : "+" + bstr[li] + "\n");
      }
      at = c[0] + c[2];
    }
    for (; at < oldEnd; at++) {
      out.push(at === an - 1 && aBare ? "=" + astr[at] + "\n%\n" : "=" + astr[at] + "\n");
    }
  }
  return out.join("");
}
