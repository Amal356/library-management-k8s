# 🚀 Guide de déploiement — K3S sur 3 VMs (VirtualBox)

Cluster cible :

| VM | Rôle | Exemple d'IP |
|---|---|---|
| `k3s-master` | server (control plane + workloads) | 192.168.56.10 |
| `k3s-agent1` | agent (worker) | 192.168.56.11 |
| `k3s-agent2` | agent (worker) | 192.168.56.12 |

Remplace les IP par les tiennes (`ip -4 a` dans chaque VM).

---

## 0. Préparer les VMs (à faire sur les 3)

**Réseau VirtualBox** : chaque VM a besoin
- d'un adaptateur **NAT** (accès Internet pour télécharger K3S et les images), **et**
- d'un adaptateur **Réseau privé hôte (Host-only)** ou **Accès par pont (Bridged)** pour que les VMs se voient entre elles et que ton PC puisse ouvrir l'application.

**Noms uniques — très important si les VMs ont été clonées** : K3S refuse deux nœuds avec le même hostname.

```bash
# sur chaque VM, avec son propre nom
sudo hostnamectl set-hostname k3s-master      # k3s-agent1 / k3s-agent2 sur les autres
# si VM clonée : régénérer le machine-id
sudo rm -f /etc/machine-id && sudo systemd-machine-id-setup
sudo reboot
```

Vérifier que les VMs se pingent : `ping 192.168.56.11` depuis le master, etc.

---

## 1. Installer K3S

### Master

```bash
curl -sfL https://get.k3s.io | sh -s - server \
  --node-ip 192.168.56.10 \
  --write-kubeconfig-mode 644

sudo cat /var/lib/rancher/k3s/server/node-token     # copier ce token
kubectl get nodes
```

> `--node-ip` force K3S à utiliser l'interface host-only/bridged (et non l'interface NAT 10.0.2.15, identique sur toutes les VMs VirtualBox → sinon le réseau entre pods ne marche pas).

### Agents (agent1 puis agent2)

```bash
curl -sfL https://get.k3s.io | \
  K3S_URL=https://192.168.56.10:6443 \
  K3S_TOKEN=<token-du-master> \
  sh -s - agent --node-ip 192.168.56.11        # .12 sur agent2
```

### Vérification (sur le master)

```bash
kubectl get nodes -o wide
# NAME         STATUS   ROLES                  ...   INTERNAL-IP
# k3s-master   Ready    control-plane,master   ...   192.168.56.10
# k3s-agent1   Ready    <none>                 ...   192.168.56.11
# k3s-agent2   Ready    <none>                 ...   192.168.56.12
```

---

## 2. Publier le code et les images

1. Créer un dépôt **public** `library-management-k8s` sur GitHub et y pousser ce projet.
2. L'onglet **Actions** lance automatiquement *Build & push images* (≈ 3–5 min). Il construit les 4 images et les publie sur `ghcr.io/<github-user>/library-*:1.0.0`.
3. Rendre les images publiques : GitHub → ton profil → **Packages** → pour chacun des 4 packages → **Package settings** → **Change visibility** → **Public**.
   *(Sinon les nœuds K3S ne peuvent pas les télécharger : erreur `ImagePullBackOff`.)*

---

## 3. Déployer l'application (sur le master)

```bash
sudo apt-get install -y git
git clone https://github.com/<github-user>/library-management-k8s.git
cd library-management-k8s
./scripts/deploy-k8s.sh <github-user>
```

Ce que fait le script :
1. crée `k8s/base/config/secrets.env` avec des mots de passe aléatoires (fichier ignoré par git) ;
2. remplace `GITHUB_USER` dans `k8s/kustomization.yaml` ;
3. `kubectl apply -k k8s/` (namespace, quota, config, secret, bases, microservices, frontend, ingress, network policies) ;
4. attend que les StatefulSets puis les Deployments soient prêts.

Déploiement manuel équivalent :

```bash
cp k8s/base/config/secrets.env.example k8s/base/config/secrets.env   # puis éditer les valeurs
sed -i 's/GITHUB_USER/<github-user>/g' k8s/kustomization.yaml
kubectl apply -k k8s/
```

---

## 4. Vérifier et tester

```bash
./scripts/check-status.sh
kubectl -n library get pods -o wide        # les pods sont répartis sur les 3 nœuds
```

Ouvrir dans le navigateur de ton PC : **http://192.168.56.10/** (ou l'IP de n'importe quel nœud).

Données de démonstration :

```bash
./scripts/init-sample-data.sh 192.168.56.10
# admin@library.com / admin123
```

### Captures conseillées pour le rendu
- `kubectl get nodes -o wide` (3 nœuds Ready)
- `kubectl -n library get all,pvc,ingress,networkpolicy -o wide`
- l'application dans le navigateur (catalogue, emprunt)
- un pod supprimé puis recréé automatiquement (self-healing)

---

## 5. Dépannage

| Symptôme | Cause probable / solution |
|---|---|
| `ImagePullBackOff` | Packages GHCR encore privés, ou mauvais `<github-user>` dans `k8s/kustomization.yaml`. `kubectl -n library describe pod <pod>` |
| Pod en `Init:0/1` longtemps | La base n'est pas prête : `kubectl -n library logs sts/postgres` / `sts/mongodb` |
| Agent qui ne rejoint pas le cluster | Hostname identique (VM clonée), mauvais token, port 6443 bloqué : `sudo journalctl -u k3s-agent -f` |
| Les services ne se joignent pas entre nœuds | `--node-ip` non défini → K3S utilise l'IP NAT 10.0.2.15. Réinstaller avec `--node-ip` |
| Page blanche / 404 | `kubectl -n library get ingress` et `kubectl -n kube-system get pods -l app.kubernetes.io/name=traefik` |
| Mot de passe changé dans `secrets.env` mais la base refuse | Les bases n'utilisent le mot de passe qu'à la 1ʳᵉ initialisation : `./scripts/cleanup.sh` puis redéployer |

> ℹ️ Les volumes `local-path` sont liés au nœud où la base a démarré. Si tu fais un `kubectl drain` du nœud qui héberge PostgreSQL ou MongoDB, la base restera `Pending` jusqu'au `kubectl uncordon` — c'est normal pour un stockage local.

## Nettoyage

```bash
./scripts/cleanup.sh
```
