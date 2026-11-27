# Editing In the News and Our Updates

The easiest way is the admin page: open **/admin**, choose **Articles**, then
**In the News** or **Our Updates**. Fill in the form and click **Add to the
Page**; it shows on the website straight away. **Edit** next to an entry opens it
in the form, and **Delete Selected** removes ticked entries (it asks for the
delete password).

The first time, the list says the page is showing entries from `news.json` or
`updates.json`. Click **Copy Them In to Edit** to bring those in. Once anything
has been added on the admin page, the website shows only what is listed there,
and the two files below are only a backup (they are also what GitHub Pages shows,
since it has no database).

To add a picture, click **Upload a Picture** (or **Upload a Photo**) under the
picture field and choose a JPEG, PNG, WebP or GIF. The admin page shrinks large
photos before uploading, fills in the field, and shows a small preview; the picture
is kept once you add or save the entry. Every picture also needs **What the
Picture Shows**, a short description for people who can't see it.

Only use pictures you have the right to use: your own photos, or ones you have
permission for in writing (with permission from everyone recognisable in them, and
a parent's for anyone under 18). A credit line is not permission. Pictures must be
stored on this site, uploaded or in `assets/`; links to pictures on other sites
are refused, and the pages would not show them.

The rest of this file explains the two files, for editing them by hand.

# Adding one of our own updates

**Our Updates** (`updates.html`) is YME's own news: an event we ran, a meeting
with a legislator, a new school we are working with, what is coming up. Each
update is an entry in `public/updates.json`. Add a new one at the top of the
`"updates"` list (the page sorts by date anyway, newest first):

    {
      "id": "meeting-representative-smith",
      "kind": "Advocacy",
      "title": "We Met Representative Smith About STEM in Schools",
      "date": "2026-11-20",
      "image": "assets/updates/representative-smith.jpg",
      "alt": "Four YME board members with Representative Smith in her office",
      "credit": "Photo: Young Medical Engineers",
      "body": [
        "First paragraph: what happened, who was there, when and where.",
        "Second paragraph: why it matters for students.",
        "Optional third paragraph: what happens next, or how to get involved."
      ],
      "links": [
        { "text": "Read the Bill", "href": "https://..." }
      ]
    }

(The names in that example are made up; write about what really happened.)

- `id`: lowercase words and dashes. The update's own link is
  `updates.html#` followed by the id, handy for Instagram and emails.
- `kind`: a short label shown above the title, such as `Event`, `Advocacy`,
  `Partnership` or `Milestone`. Optional.
- `date`: the day it happened or was posted, as `YYYY-MM-DD`.
- `body`: one string per paragraph. Plain text only; no HTML.
- `image`, `alt`, `credit`: optional. Put the photo in
  `public/assets/updates/`, about 1600 pixels wide. `alt` says what is in the
  picture for anyone who cannot see it. Only use photos you may: your own,
  with permission from everyone recognisable in them (and from a parent for
  students under 18).
- `links`: optional buttons under the update. The first one is red, the
  rest are outlined. Links to other sites open in a new tab.

Keep it factual: only write what the team can confirm.

# Adding a news link

The Articles page is two curated lists of other people's work, both read from
`public/news.json`: `"articles"` and `"podcasts"`. Add an entry at the top of
whichever list it belongs in. The page describes itself as a monthly round-up,
so it is worth adding a few each month rather than letting it go stale.

    {
      "title": "Their headline, as they wrote it",
      "source": "Publication name",
      "date": "2026-11-14",
      "url": "https://...",
      "note": "One sentence in your own words on why it is worth reading."
    }

Add `"image"`, `"alt"` and `"credit"` to give it a picture (see below). An entry
without them is a text card.

Nothing else to change. The page reads the file on load.

## Images

A card shows a picture if you add `"image"`, a description for people who can't
see it in `"alt"` (required whenever there is a picture), and a credit line under
it if you add `"credit"`:

      "image": "assets/news/smart-bandage.jpg",
      "alt": "A flexible bandage with tiny sensors on a forearm",
      "credit": "Photo: NIH"

`image` must be a file stored on this site: one uploaded on the admin page, or a
file you put in `public/assets/news/`. Links to pictures on other sites are not
allowed. The pages won't show them, and the site's security settings block
them. Loading another site's picture also tells that site who is visiting us.

Only use pictures you have the right to use. A credit line is not permission:
a photo credited "Credit: Caltech" or to a named photographer belongs to them.
Work made by US federal agencies (NIH, NSF, NASA, FDA) is usually public domain,
but check each one, because those sites also publish photos taken by universities
and other people. When in doubt, leave the picture out; a text card is fine.

