# URL Shortener - DevOps Final

Node.js/Express URL shortener deployed to a Google Cloud VM with Docker and Ansible.

- Dependency: `express`
- Start command: `node server.js`
- Port: `3000`
- `BASE_URL` env var sets the host used in short links (default `http://localhost:3000`)

## Docker

Build and run:

```bash
docker build -t url-shortener .
docker run -d --name url-shortener -p 3000:3000 url-shortener
```

Then go to http://localhost:3000. Remove the test container when done:

```bash
docker rm -f url-shortener
```

## Ansible

### Setup

On the control machine, install Ansible, then the role and collection the playbook needs (listed in `requirements.yml`):

- `geerlingguy.docker` role - installs Docker
- `community.docker` collection - builds the image and runs the container

```bash
ansible-galaxy install -r requirements.yml
```

`inventory.ini` lists the VM:

```ini
[app]
final1 ansible_host=final1 ansible_user=root
```

- `ansible_host` - address to SSH to (I use my Tailscale hostname)
- `ansible_user` - SSH user, needs root or sudo

Test the connection with `ansible -i inventory.ini app -m ping`.

### Running

```bash
ansible-playbook -i inventory.ini deploy.yml
```

The playbook:

1. Installs `git` and `python3-requests` (needed by the docker modules), then runs the `geerlingguy.docker` role. The role adds Docker's apt repo, installs Docker, and starts and enables the service.
2. Clones the repo to `/opt/url-shortener`, or pulls the latest changes if it is already there.
3. Builds the `url-shortener` image, tagged with the current git commit. New commits get a new image, and if the image for that commit already exists it is skipped.
4. Runs a container named `url-shortener` on port 3000 with `BASE_URL=http://localhost:3000`, so short links match the curl tests run on the VM. `docker_container` only recreates the container when the image or settings change, so running the playbook again does not make duplicates or name conflicts.

## Testing (run on the VM)

```bash
# 1. should return 200 and the html page
curl -i http://localhost:3000/

# 2. should return 201 with a shortUrl
curl -i -X POST http://localhost:3000/api/shorten -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'

# 3. same request again, should return 200 and the same shortUrl
curl -i -X POST http://localhost:3000/api/shorten -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'

# 4. should return 302 with Location: https://example.com/ (use the code from test 2)
curl -i http://localhost:3000/<code>

# 5. should return 400 with an error message
curl -i -X POST http://localhost:3000/api/shorten -H 'Content-Type: application/json' -d '{"url":"not-a-url"}'
```

The provided `server.js` didn't return the `existing` field shown in the exam examples, so I added it: test 2 returns `"existing": false` (201) and test 3 returns `"existing": true` (200). This is the only change to the app code.

## AI Usage

I used Claude (through Claude Code) to help with this project. It helped me to draft the Dockerfile, .dockerignore, deploy.yml, inventory.ini, requirements.yml and this README. I had it use the geerlingguy.docker role from class to install Docker.

To check its work, I built and ran the image locally and tested the endpoints with curl, and ran a syntax check on the playbook. This was done before any deployment to a remote machine was done or any code was published. 

In addition, a coding agent from a seperate AI lab (OpenAI), was used for critical review to find what was missed by the coding agnet and I missed. 

After this was done, I ran the first deployment and curl tests 1, 4 and 5 on the actual GCP VM myself. Claude also added the `existing` field to server.js, and ran the playbook on final1 for later changes and on a second machine (Debian 12) to check that the deployment is reproducible. Claude captured the second playbook run (`proof/deployment_rerun.txt`, changed=0) and the final tests 2-4 (`proof/web_verification2-3.txt`, `proof/web_verification4.txt`) over SSH, and I reviewed them. All points of the final exam checklist were human-reviewed and improved.

Commit messages were created by Claude and approved by me to push to the repository.

# Proof

Proof of the deployment and curl tests is in `/proof`:

- `requirements_install.png` - installing the role and collection
- `deployment.txt` - first playbook run on a fresh VM
- `deployment_rerun.txt` - second run, `changed=0` (no duplicate containers)
- `web_verification1.txt` to `web_verification5.txt` - the five curl tests 