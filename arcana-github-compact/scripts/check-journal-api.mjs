import assert from "node:assert/strict";
const origin = process.env.JOURNAL_TEST_ORIGIN || "http://127.0.0.1:5173";
if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname))
  throw new Error("Run these fixture checks against a local preview only.");
const userOne = {
  username: process.env.JOURNAL_TEST_USERNAME || "qa-reader-one",
  code: process.env.JOURNAL_TEST_CODE || "local-test-code-one-2026",
};
const userTwo = {
  username: process.env.JOURNAL_SECOND_USERNAME || "qa-reader-two",
  code: process.env.JOURNAL_SECOND_CODE || "local-test-code-two-2026",
};
const configured = await (await fetch(`${origin}/api/auth/status`)).json();
if (!configured.configured) {
  const setup = await fetch(`${origin}/api/auth/setup`, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({
      setupKey:
        process.env.JOURNAL_TEST_SETUP_KEY || "dev-only-setup-key-for-local",
      users: [userOne, userTwo],
    }),
  });
  assert.equal(setup.status, 200, await setup.text());
}
const signIn = await fetch(`${origin}/api/auth/login`, {
  method: "POST",
  headers: { origin, "content-type": "application/json" },
  body: JSON.stringify(userOne),
});
assert.equal(signIn.status, 200, "Sign in with local test account one.");
const rawCookie = signIn.headers.getSetCookie().join("; ");
assert.match(rawCookie, /HttpOnly/);
assert.match(rawCookie, /SameSite=Lax/);
const cookie = signIn.headers
  .getSetCookie()
  .map((c) => c.split(";")[0])
  .join("; ");
assert(cookie, "Local username authentication is required.");
const headers = { cookie, "content-type": "application/json", origin };
const id = crypto.randomUUID();
let revision = 0;
const reading = {
  id,
  revision: 0,
  title: "API fixture",
  date: "2026-12-08",
  spread: "daily",
  mood: "Calm",
  question: "What can I notice?",
  impressions: "A quiet light.",
  reflection: "Take a pause.",
  revealed: true,
  cards: [{ cardId: "the-star", reversed: true, photo: null }],
  strokes: [
    {
      color: "#263e3a",
      size: 3,
      erase: false,
      points: [
        { x: 0.2, y: 0.2, p: 0.5 },
        { x: 0.8, y: 0.7, p: 0.8 },
      ],
    },
    {
      color: "#315f68",
      size: 5,
      erase: false,
      points: [
        { x: 0.3, y: 1.8, p: 0.5 },
        { x: 0.7, y: 2.2, p: 0.75 },
      ],
    },
  ],
};
async function request(path, options = {}) {
  return fetch(`${origin}${path}`, options);
}
try {
  assert.equal((await request("/api/readings")).status, 401);
  assert.equal(
    (
      await request("/api/readings", {
        headers: {
          "oai-authenticated-user-id": "spoof",
          "oai-authenticated-user-email": "spoof@example.test",
        },
      })
    ).status,
    401,
  );
  let response = await request(`/api/readings/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(reading),
  });
  assert.equal(response.status, 200, await response.clone().text());
  revision = (await response.json()).revision;
  assert.equal(revision, 1);
  response = await request(`/api/readings/${id}`, { headers: { cookie } });
  assert.equal(response.status, 200);
  const saved = await response.json();
  assert.deepEqual(saved.strokes, reading.strokes);
  assert.equal(saved.cards[0].reversed, true);
  response = await request(`/api/readings/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...reading, revision, title: "Updated fixture" }),
  });
  assert.equal(response.status, 200);
  revision = (await response.json()).revision;
  assert.equal(
    (
      await request(`/api/readings/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ ...reading, revision: 1 }),
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request(`/api/readings/${id}`, {
        method: "PUT",
        headers: { ...headers, origin: "https://elsewhere.example" },
        body: JSON.stringify({ ...reading, revision }),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await request(`/api/readings/${id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          ...reading,
          revision,
          cards: [{ cardId: "not-a-card", reversed: false, photo: null }],
        }),
      })
    ).status,
    400,
  );
  const list = await (
    await request("/api/readings", { headers: { cookie } })
  ).json();
  assert(list.readings.some((r) => r.id === id));
  const photo = new FormData();
  photo.set(
    "photo",
    new Blob(["not an image"], { type: "image/jpeg" }),
    "fake.jpg",
  );
  assert.equal(
    (
      await request("/api/photos", {
        method: "POST",
        headers: { cookie, origin },
        body: photo,
      })
    ).status,
    400,
  );
  assert.equal((await request("/api/card-notes/the-world")).status, 401);
  assert.equal((await request("/api/card-history/the-star")).status, 401);
  const history = await (
    await request("/api/card-history/the-star", { headers: { cookie } })
  ).json();
  const appearance = history.readings.find((r) => r.id === id);
  assert(appearance, "A card should link back to its saved reading.");
  assert.equal(appearance.impressions, reading.impressions);
  assert.equal(appearance.reversed, true);
  assert.equal(appearance.hasSketch, true);
  const noteUrl = "/api/card-notes/the-world?orientation=reversed";
  const original = await (
    await request(noteUrl, { headers: { cookie } })
  ).json();
  const uprightBefore = await (
    await request("/api/card-notes/the-world?orientation=upright", {
      headers: { cookie },
    })
  ).json();
  let noteRevision = original.revision;
  try {
    const wrote = await request(noteUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        text: "Temporary card-note fixture",
        strokes: reading.strokes,
        revision: noteRevision,
      }),
    });
    assert.equal(wrote.status, 200, await wrote.clone().text());
    noteRevision = (await wrote.json()).revision;
    const restored = await (
      await request(noteUrl, { headers: { cookie } })
    ).json();
    assert.equal(restored.text, "Temporary card-note fixture");
    assert.deepEqual(restored.strokes, reading.strokes);
    const uprightAfter = await (
      await request("/api/card-notes/the-world?orientation=upright", {
        headers: { cookie },
      })
    ).json();
    assert.deepEqual(
      uprightAfter,
      uprightBefore,
      "Upright and reversed note pages must stay separate.",
    );
    assert.equal(
      (
        await request(noteUrl, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            text: "Stale edit",
            strokes: [],
            revision: original.revision,
          }),
        })
      ).status,
      409,
    );
    assert.equal(
      (await request("/api/card-notes/not-a-card", { headers: { cookie } }))
        .status,
      400,
    );
    assert.equal(
      (
        await request("/api/card-notes/the-world?orientation=invalid", {
          headers: { cookie },
        })
      ).status,
      400,
    );
  } finally {
    if (noteRevision !== original.revision) {
      const restore = await request(noteUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify({ ...original, revision: noteRevision }),
      });
      assert.equal(restore.status, 200, "Restore original local card notes.");
    }
  }
  console.log(
    "Passed: per-card note persistence with handwriting, orientation isolation, conflict protection, private access, validation, and links to reading reflections.",
  );
  const secondSignIn = await request("/api/auth/login", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(userTwo),
  });
  assert.equal(
    secondSignIn.status,
    200,
    "Sign in with local test account two.",
  );
  const cookieTwo = secondSignIn.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const secondList = await (
    await request("/api/readings", { headers: { cookie: cookieTwo } })
  ).json();
  assert(
    !secondList.readings.some((r) => r.id === id),
    "Second user must not see the first user reading.",
  );
  assert.equal(
    (await request(`/api/readings/${id}`, { headers: { cookie: cookieTwo } }))
      .status,
    404,
  );
  const secondHistory = await (
    await request("/api/card-history/the-star", {
      headers: { cookie: cookieTwo },
    })
  ).json();
  assert(!secondHistory.readings.some((r) => r.id === id));
  const privateNoteUrl = "/api/card-notes/the-star?orientation=upright";
  const firstNotes = await (
    await request(privateNoteUrl, { headers: { cookie } })
  ).json();
  const secondNotesBefore = await (
    await request(privateNoteUrl, { headers: { cookie: cookieTwo } })
  ).json();
  const secondWrite = await request(privateNoteUrl, {
    method: "PUT",
    headers: { ...headers, cookie: cookieTwo },
    body: JSON.stringify({
      text: "Only user two can see this fixture",
      strokes: reading.strokes,
      revision: secondNotesBefore.revision,
    }),
  });
  assert.equal(secondWrite.status, 200);
  const secondRev = (await secondWrite.json()).revision;
  assert.deepEqual(
    await (await request(privateNoteUrl, { headers: { cookie } })).json(),
    firstNotes,
    "A second-user note must not alter the first-user note.",
  );
  assert.equal(
    (
      await request(privateNoteUrl, {
        method: "PUT",
        headers: { ...headers, cookie: cookieTwo },
        body: JSON.stringify({ ...secondNotesBefore, revision: secondRev }),
      })
    ).status,
    200,
  );
  const image = new FormData();
  image.set(
    "photo",
    new Blob(
      [
        Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lVQAAAAASUVORK5CYII=",
          "base64",
        ),
      ],
      { type: "image/png" },
    ),
    "fixture.png",
  );
  const photoResponse = await request("/api/photos", {
    method: "POST",
    headers: { cookie, origin },
    body: image,
  });
  assert.equal(photoResponse.status, 201);
  const photoId = (await photoResponse.json()).id;
  assert.equal(
    (
      await request(`/api/photos/${photoId}`, {
        headers: { cookie: cookieTwo },
      })
    ).status,
    404,
  );
  assert.equal((await request(`/api/photos/${photoId}`)).status, 401);
  assert.equal(
    (
      await request("/api/auth/setup", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({
          setupKey: "invalid",
          users: [userOne, userTwo],
        }),
      })
    ).status,
    409,
    "Setup must close permanently after the two users exist.",
  );
  assert.equal(
    (
      await request("/api/auth/login", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({ ...userOne, code: "wrong-code" }),
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await request("/api/auth/logout", {
        method: "POST",
        headers: { cookie: cookieTwo, origin },
      })
    ).status,
    200,
  );
  assert.equal(
    (await request("/api/readings", { headers: { cookie: cookieTwo } })).status,
    401,
    "Sign-out must revoke the session.",
  );
  console.log(
    "Passed: two-user sign-in, separate reading lists, private card notes, photo ownership, closed account setup, wrong-code rejection, and session revocation.",
  );
  console.log(
    "Passed: authentication, spoofed identity rejection, save/reopen with strokes, revisions, stale-device conflict, origin checks, card validation, journal listing, and image validation.",
  );
} finally {
  if (revision) {
    const cleanup = await request(`/api/readings/${id}?revision=${revision}`, {
      method: "DELETE",
      headers: { cookie, origin },
    });
    assert.equal(cleanup.status, 200);
    assert.equal(
      (await request(`/api/readings/${id}`, { headers: { cookie } })).status,
      404,
    );
    console.log("Temporary API reading removed.");
  }
}
