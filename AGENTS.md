## Owner-directed commit identity
When committing on the repository owner’s behalf, use the exact author and committer identity:

    git config --local user.name whemix
    git config --local user.email 35859671+whemix@users.noreply.github.com

Before committing, verify both `git var GIT_AUTHOR_IDENT` and
`git var GIT_COMMITTER_IDENT`. Stop if either is incorrect, including
when environment variables override local settings. For API or browser
commits, verify both identities on the resulting commit before pushing
or accepting it. Never use noreply@users.noreply.github.com.

Use a fresh clone of webtabos-community after the attribution correction;
do not merge or pull its old history into the corrected branch.
External open-source contributors must use their own identities.
