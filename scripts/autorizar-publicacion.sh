#!/usr/bin/env bash
# Ejecutar una vez desde Google Cloud Shell con una cuenta administradora.
set -euo pipefail

project=cultura-viva-2026
number=945735123720
pool=cv-publicacion
account="cv-publicar@${project}.iam.gserviceaccount.com"
repo_id=1501133061
workflow="Josxe155/Cultura-Viva/.github/workflows/publicar.yml@refs/heads/main"
condition="assertion.repository_id=='$repo_id' && assertion.repository_owner_id=='251517712' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='$workflow' && assertion.event_name in ['push','workflow_dispatch']"

if [[ $(gcloud projects describe "$project" --format='value(projectNumber)') != "$number" ]]; then
  echo "Comprueba el acceso al proyecto $project." >&2
  exit 1
fi

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project="$project"

if ! gcloud iam service-accounts describe "$account" --project="$project" >/dev/null 2>&1; then
  gcloud iam service-accounts create cv-publicar --display-name="Publicación de Cultura Viva" --project="$project"
fi

pools=(gcloud iam workload-identity-pools)
location=(--location=global --project="$project")
if ! "${pools[@]}" describe "$pool" "${location[@]}" >/dev/null 2>&1; then
  "${pools[@]}" create "$pool" "${location[@]}" --display-name="Cultura Viva Hosting"
fi

provider=(github --workload-identity-pool="$pool" "${location[@]}")
if ! "${pools[@]}" providers describe "${provider[@]}" >/dev/null 2>&1; then
  "${pools[@]}" providers create-oidc "${provider[@]}" \
    --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
    --attribute-condition="$condition"
fi

actual=$("${pools[@]}" providers describe "${provider[@]}" --format='value(attributeCondition)')
if [[ "$actual" != "$condition" ]]; then
  echo "El proveedor existente tiene una condición distinta. Revisa el proveedor antes de continuar." >&2
  exit 1
fi

gcloud iam service-accounts add-iam-policy-binding "$account" --project="$project" \
  --member="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/attribute.repository_id/$repo_id" \
  --role=roles/iam.workloadIdentityUser --condition=None --quiet --format=none

for role in firebasehosting.admin firebaserules.admin datastore.indexAdmin serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$account" \
    --role="roles/$role" --condition=None --quiet --format=none
done
echo "Autorización configurada. Ya puedes volver a ejecutar Publicar Cultura Viva en GitHub Actions."
