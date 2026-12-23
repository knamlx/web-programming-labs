import os
from app import create_app
from app.db import local_cluster

app = create_app()
if __name__ == "__main__":
    local_cluster()
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5012")), debug=False)
