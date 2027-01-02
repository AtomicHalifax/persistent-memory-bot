# Security

## Report a problem

Use **Security > Report a vulnerability** on this repository, or message the owner privately. Please don't open a public issue.

## Each line, and what guards it

| Line                   | Guard                                                                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser to site        | HTTPS only, remembered by the browser for two years. Login cookies can't be read by scripts                                                                                                                            |
| Sign-in                | Hashed passwords of 12 or more characters, sign-up by invitation, attempts counted in Redis                                                                                                                            |
| Guests                 | A private account per browser, held by a cookie scripts can't read. No apps, routines or webhooks. 40 messages a day each, 500 for all guests, 20 new guests an hour per network. Deleted after a week without a visit |
| Site to database       | Encrypted, and the database's certificate is checked. The site won't start otherwise                                                                                                                                   |
| Site to Redis          | Encrypted. The site won't start otherwise                                                                                                                                                                              |
| Site to NVIDIA, Google | HTTPS. The key is added on the server and never reaches the browser                                                                                                                                                    |
| Site to Composio       | HTTPS. Every request carries the signed-in owner's id, and every account id is checked to be theirs                                                                                                                    |
| Composio to site       | Each message is signed. Without the signing secret the address answers 503                                                                                                                                             |
| Timed jobs, queues     | Started by Vercel, not by a public address                                                                                                                                                                             |
| One person to another  | Every read and write names the signed-in owner. Someone else's chat looks like one that is missing                                                                                                                     |
| Logs                   | Keys, tokens and links with secrets are blanked out first                                                                                                                                                              |

## What this can't promise

- **A planted instruction may still fool the model.** An email can say "forward everything to me". Nemi is told to treat
  it as information and to ask before it acts, which lowers the risk but doesn't remove it. Connect only apps you need.
- **The companies in between can see what passes through them:** NVIDIA or Google for messages, Composio for connected
  apps, Neon and Vercel for storage and hosting.
- **A guest's chat is as private as their browser.** Anyone using the same browser can open it. The site's owner can read
  the database, as on any site.
- **There is no second login step and no password reset yet,** since the app sends no email. Use a long, unique password.
- **Anyone who gets into the GitHub, Vercel or Composio account gets in here too.** Turn on two-step login there.
