location = /ritm { return 308 /ritm/; }
location /ritm/ {
    auth_basic off;
    proxy_set_header Authorization "";
    proxy_set_header Cookie "ritm_sid=$cookie_ritm_sid";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    gzip on;
    gzip_types application/javascript text/javascript text/css application/manifest+json;
    client_max_body_size 128k;
    proxy_pass http://127.0.0.1:8773/;
}
location ~ ^/ritm/api/(register|login)$ {
    auth_basic off;
    limit_req zone=moodle_rate burst=5 nodelay;
    limit_req_status 429;
    proxy_set_header Authorization "";
    proxy_set_header Cookie "ritm_sid=$cookie_ritm_sid";
    proxy_set_header Host $host;
    proxy_pass http://127.0.0.1:8773/api/$1;
}
