# Autorizar la publicación de Cultura Viva

## Configurar el acceso

Usa la cuenta que administra el proyecto `cultura-viva-2026`. Revisa el script antes de ejecutarlo. Google Cloud solicitará tu autorización para configurar los permisos.

```bash
cat scripts/autorizar-publicacion.sh
```

El script crea una cuenta de publicación y configura una identidad para el flujo de GitHub Actions en la rama principal. Asigna permisos para administrar Hosting, reglas de seguridad e índices de Firestore, y para consumir las API del proyecto.

```bash
bash scripts/autorizar-publicacion.sh
```

## Verificar la publicación

Cuando termine la configuración, abre [Publicar Cultura Viva](https://github.com/Josxe155/Cultura-Viva/actions/workflows/publicar.yml), selecciona **Run workflow** en `main` y comprueba el resultado. Los siguientes cambios del sitio se publicarán automáticamente al pasar las pruebas.
