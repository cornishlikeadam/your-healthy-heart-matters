# The domain: yourhealthyheartmatters.com

The public copy of the site (GitHub Pages) is set to answer at **yourhealthyheartmatters.com**. The new address takes time to spread. Until it does, some people still get the old host.

GoDaddy is the registrar. Until December 27, 2026 the name servers were Namecheap's (`dns1` and `dns2.namecheaphosting.com`), so records typed at GoDaddy did nothing. That day KJ approved the switch and they became GoDaddy's: `ns49.domaincontrol.com` and `ns50.domaincontrol.com`. Records are now edited at GoDaddy, under DNS for the domain.

## What is set at GoDaddy now

| Type | Name | Value | For |
|---|---|---|---|
| A | @ | 185.199.108.153, .109.153, .110.153, .111.153 (four records) | The website |
| CNAME | www | cornishlikeadam.github.io | The website |
| MX | @ | yourhealthyheartmatters-com.mail.protection.outlook.com, priority 0 | Email (Microsoft) |
| TXT | @ | the NETORG line and the `v=spf1` line | Email |
| TXT | default._domainkey | the DKIM key | Email |
| A | autodiscover, autoconfig, mail, webmail, cpanel, webdisk, cpcontacts, cpcalendars, whm, ftp | 162.0.235.232 | The old Namecheap host |
| SRV | _autodiscover, _caldavs, _carddavs (all `._tcp`) | as before | The old Namecheap host |

**Never delete the MX or TXT records.** They carry the email for @yourhealthyheartmatters.com.

Two records GoDaddy added by itself were removed: its "Parked" A record, which fights the website, and a `_dmarc` quarantine rule, which was not there before and could have sent real mail to spam.

## Going back

Change the name servers at GoDaddy back to `dns1.namecheaphosting.com` and `dns2.namecheaphosting.com`. Every old record is listed in `docs/dns-before-2026-12-27.txt`.

## The lock (HTTPS)

GitHub makes the certificate by itself after the new address has spread, which can take up to two days. Then turn on **Enforce HTTPS** in the repo's Pages settings. Until then a browser may warn about the certificate.

## Repo side

- `tools/static.mjs` writes `dist/CNAME`. The `gh-pages` branch is the published copy.
- Links are relative, so the copy works at the domain and under github.io. The “page isn’t here” page is told where the site starts, because a wrong address can be any number of folders deep. If the repo gets a new name, change the folder name in `tools/static.mjs` too.
- The desk, messages, meetings and watch rooms need `node server.js`. The public copy does not have them. Its `/admin/` page says so and has no password box.
- If the domain later points at a real Node host, remove the CNAME file from `gh-pages`.
