#!/bin/bash
# Retrouve les petites photos laissées dans le journal d'un essai de GitHub :   bash photos-du-journal.sh numéro-du-job dossier
mkdir -p "$2"; gh api "repos/alexdreano/la-recre/actions/jobs/$1/logs" > "$2/journal.txt"; grep -oE 'PHOTO [a-z-]+ [A-Za-z0-9+/=]+' "$2/journal.txt" | while read -r _ n b; do echo "$b" | base64 -d > "$2/$n.jpg"; echo "$2/$n.jpg"; done
