# Facts

`research/facts.md` is the only place the new site takes facts from. `check-site.mjs` compares the site with it and fails on a phone, price, approval, distance, person or award that isn't there. That check can't tell a true line from a false one, so don't add a line only to get past it.

## Form

Keep the sections the capture started. Under "Projects", one heading for each:

```
### Green Acres
- Name: Green Acres. pages/projects-green-acres.md
- Type: plots. Status: open. Listed under "Ongoing" on the home page, seen 12 March 2027
- Rate: 2150 per sq ft. brochures/green-acres.pdf page 4, undated. ASK: is it current?
- Approval: DTCP 123/2021. Brochure page 2, stamped on the plan
- Plan: brochure page 3, 64 plots with an area statement. Traceable
- Nearby: Railway station, 1.2 km. Brochure page 1
- Plot status: none that can be trusted, so "ask"
- Conflict: page says 60 plots, plan shows 64. Using the plan. ASK
```

Write figures the way the data will hold them (`2150`), so the checker finds them.

## Which source wins

1. What the client tells you now, with the date
2. A stamped approval, or the approved plan
3. A dated brochure or price list
4. The project's own page
5. The home page, headlines and page descriptions
6. A property portal or a social post. Use these only to spot conflicts

The newer wins within a level. If two sources of the same level disagree and it matters to a buyer, the site shows neither, and it goes under "Ask the client".

An approval number may sometimes be looked up on the authority's public register, such as the state RERA site. If you look it up, record the date and what it said. Don't write "RERA approved" from a logo on a banner.

## Placeholders

Old property sites are often built from a template and never finished. Don't import a plot list if any of these is true:

- The same list, or nearly, is on another project
- Numbers run too evenly: `V-01` to `V-12`, every plot 1,200 sq ft, statuses in a repeating pattern
- The count doesn't match the plan or the text
- It appears in code but the page never shows it
- Sizes don't match those printed on the plan

The same goes for text. "Swimming pool, gymnasium, clubhouse" on a layout of bare plots is a template talking. So is a set of features that is word for word the same on every project. Leave them out, and list them in PROGRESS.md.

## Claims

| On the old site | On the new one |
| --- | --- |
| "25+ years of excellence" | The founding year, if a dated source gives it |
| "1000+ happy families" | Nothing, unless the client gives the count |
| "5 minutes from the airport" | The distance in kilometres from the brochure, or nothing |
| "Premium gated community" | Gated only if the plan shows a wall and a gate |
| "Assured returns", "prices will double" | Never |
| "Ready to occupy" | Only with a completion date |
| A review with no name | Nothing |
| A person's photograph from a stock site | Nothing |

Don't work out a "from" price by guessing a size. If the rate is known and no size is, show the rate alone. If neither is clear, the site says "Price on request", and works without one.

## Plot status

`available`, `booked` and `sold` need a list from the client with a date. The starter then says how old the snapshot is. With no list, use `ask`: the site shows the plot, its size and its facing, and offers to ask on WhatsApp. That is useful and true.

## Photographs and names

Use the company's own photographs. Leave out stock pictures, pictures with another firm's watermark, and pictures of identifiable customers whose permission isn't clear. Staff who are named on the old site can be named on the new one, in the same role.
