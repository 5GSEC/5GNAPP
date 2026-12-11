# 5GNAPP

**5G-native management platform**

5GNAPP is a comprehensive platform for managing 5G networks, featuring network monitoring, security analysis, and xApp orchestration capabilities.

## 🚀 Features

- **5G Network Management**: Comprehensive network monitoring and control
- **Security Analysis**: Integrated with MobiLLM for intelligent threat detection
- **xApp Orchestration**: Build, deploy, and manage network applications
- **Real-time Monitoring**: Live network telemetry and event processing
- **Web Dashboard**: React-based user interface for network operations

## 📋 Prerequisites

- Node.js 18+ (20 or 22 LTS recommended) and npm
- Python 3.8+
- Docker (for xApp deployment)
- Kubernetes cluster (optional, for production)

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/5GSEC/5GNAPP.git
cd 5GNAPP
```

### 2. Initialize MobiLLM Submodule

```bash
# Initialize and update the MobiLLM and MobiBridge submodules
git submodule update --init --recursive

# Verify MobiLLM is properly linked
ls server/MobiLLM/
```

### 3. Install Frontend Dependencies

```bash
npm install
```

### 4. Install Backend Dependencies

```bash
cd server
pip install -r requirements.txt
cd ..
```

### 5. Set Environment Variables

```bash
# Edit the set_env.sh file with your configuration
nano set_env.sh

# Make the script executable and run it
chmod +x set_env.sh
source set_env.sh
```

**Note**: The `set_env.sh` file contains template environment variables. Edit it with your actual values before running.

## 🚀 Running the Application

Using the Start Script (Linux/macOS)

```bash
# Make the script executable
chmod +x start.sh

# Run the application
./start.sh
```

## 🌐 Access the Application

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8080](http://localhost:8080)

## 🧑‍💻 Frontend Development

The frontend is built with [Vite](https://vite.dev/).

```bash
npm run dev       # start the dev server on http://localhost:3000
npm run build     # production build into build/
npm run preview   # serve the production build locally
npm test          # run unit tests with Vitest
npm run lint      # check code with ESLint
npm run format    # format code with Prettier
```

The project pins Node 22 in `.nvmrc`; with [nvm](https://github.com/nvm-sh/nvm), run `nvm use` in the repo.

To point the frontend at a backend other than `http://localhost:8080`, set
`VITE_API_BASE_URL` (for example in a `.env.local` file) before building.

## 🐍 Backend Development

```bash
cd server
pip install -r requirements-dev.txt
python3 -m pytest           # API tests; run in simulation mode, no cluster or LLM key needed
ruff check . && ruff format --check .
```

Backend settings (environment variables, in addition to those in `set_env.sh`):

| Variable                 | Default                            | Purpose                                                                                                                                                                                                                                                                                       |
| ------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CORS_ORIGINS`           | any `localhost` / `127.0.0.1` port | Comma-separated origins allowed to call the API from a browser. Set it when the UI is opened from another host, e.g. `http://10.0.0.5:3000`.                                                                                                                                                  |
| `FLASK_DEBUG`            | off                                | `1` enables Flask's debugger. Only for local development: it lets anyone who can reach the port run code on the machine.                                                                                                                                                                      |
| `HOST` / `PORT`          | `0.0.0.0` / `8080`                 | Address the API listens on.                                                                                                                                                                                                                                                                   |
| `GOOGLE_API_KEY`         | unset                              | Optional. If set, MobiLLM starts with this key; otherwise set the key on the MobiLLM page.                                                                                                                                                                                                    |
| `NAPP_DATA_SOURCE`       | `auto`                             | Service status always comes from MobiBridge (Kubernetes API on a live cluster). SDL data and xApp build/deploy are not migrated yet: with `auto` they use MobiBridge in simulation and the old `sdl_apis.py` code on a live cluster. `mobibridge` or `legacy` forces those two areas one way. |
| `MOBIBRIDGE_AUDIT_LOG`   | unset                              | Optional JSONL file where MobiBridge records xApp builds, deploys and undeploys.                                                                                                                                                                                                              |
| `MOBIBRIDGE_KUBECONFIG`  | unset                              | kubeconfig MobiBridge uses for service status. Unset: in-cluster credentials, then the first readable `$KUBECONFIG`, then `~/.kube/config`.                                                                                                                                                   |
| `MOBIBRIDGE_DOCKER_HOST` | unset                              | Docker daemon MobiBridge reads the MobiFlow Agent container's status from. Unset: `$DOCKER_HOST`, then the local socket (the user must be in the `docker` group).                                                                                                                             |

## 📁 Project Structure

```
5GNAPP/
├── src/                 # React frontend source code
├── index.html           # Vite HTML entry point
├── vite.config.js       # Vite / Vitest configuration
├── server/              # Python backend server
│   ├── MobiLLM/        # MobiLLM submodule (AI security)
│   ├── MobiBridge/     # MobiBridge submodule (bridge to the RIC, RAN and threat knowledge)
│   ├── server.py       # Main server file
│   └── requirements.txt # Python dependencies
├── xApp/               # xApp deployment directory
├── package.json        # Node.js dependencies
├── start.sh           # Startup script
└── README.md          # This file
```
