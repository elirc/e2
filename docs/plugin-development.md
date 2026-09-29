# Plugin Development Guide

## Goals
Plugins should be able to:
- register server capabilities
- mount routes under a safe namespace
- expose admin settings panels
- fail closed without crashing the platform

## Suggested contract
Each plugin should export:
- `name`
- `displayName`
- `register(serverContext)`
- `routes`
- `settingsSchema`
- `adminNavigation`

## Fail-safe startup
- Disabled plugins should be skipped during boot.
- Invalid plugins should be marked as `error` in the plugin registry and surfaced in admin settings.
- Core platform startup should continue even if a non-critical plugin fails to initialize.

## Good first plugins
- GraphQL schema generator
- Email provider adapters
- Upload scanners or virus scanning providers
- Search indexing hooks
