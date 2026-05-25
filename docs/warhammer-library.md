# warhammer-library

Shared Foundry VTT library. All owned game systems (wfrp4e, impmal, oldworld) depend on it.

## `warhammer` Global Namespace

Populated at module init. Available in all child systems after the `warhammer-lib` module loads.

```
warhammer.utility       — log, error, sleep, findUuid, findKey, findAllItems,
                          findItemId, targetedOrAssignedActors, targetsWithFallback,
                          selectedWithFallback, sortObjectEntries, getPackage,
                          getCompendiumName, getActiveDocumentOwner,
                          replacePopoutPath/Tokens, removeSelfUUID, addSheetHelpers,
                          registerPremiumModuleInitialization

warhammer.apps          — SocketHandlers, WarhammerRollDialog, WarhammerRollDialogV2,
                          WarhammerTestBase, AreaTemplate, CompendiumBrowser,
                          TokenHelpers, ChatCommands, WarhammerContextMenu,
                          WarhammerActorSheetV2, WarhammerItemSheetV2,
                          WarhammerModuleInitializer, ItemDialog, ValueDialog,
                          DragDialog, WarhammerScript, WarhammerScriptEditor,
                          WarhammerDiffEditor, WarhammerZoneConfig, WHFormApplication,
                          DraggableApp, ContainerizedApp, ChoiceConfigV2, ChoiceDecision,
                          WarhammerActiveEffectConfig, WarhammerBugReport,
                          defaultWarhammerConfig

warhammer.models        — BaseWarhammerModel, BaseWarhammerActorModel,
                          BaseWarhammerItemModel, WarhammerActiveEffectModel,
                          WarhammerMessageModel, WarhammerTestMessageModel,
                          ListModel, SingletonItemModel,
                          DocumentReferenceModel, DocumentReferenceListModel,
                          DeferredReferenceModel, DeferredReferenceListModel,
                          DiffReferenceModel, DiffReferenceListModel,
                          WarhammerActiveEffect, ChoiceModel

warhammer.documents     — WarhammerActor, WarhammerItem,
                          WarhammerRollTable, WarhammerChatMessage
```

## Base Document Classes

| Class | Extends | Purpose |
|-------|---------|---------|
| `WarhammerActor` | Foundry `Actor` | Actor data prep, test setup methods, effect application |
| `WarhammerItem` | Foundry `Item` | Item preparation, ownership helpers |
| `WarhammerActiveEffect` | Foundry `ActiveEffect` | Effect application with script support |
| `WarhammerChatMessage` | Foundry `ChatMessage` | Chat message with test result rendering |
| `WarhammerRollTable` | Foundry `RollTable` | Extended draw logic |

## Base Data Model Classes

| Class | Purpose |
|-------|---------|
| `BaseWarhammerModel` | Root — shared schema fields, `_deriveSource` |
| `BaseWarhammerActorModel` | Actor-specific base: `compendiumBrowserFilters`, item type guards (`preventItemTypes`) |
| `BaseWarhammerItemModel` | Item-specific base: properties, quality/flaw helpers |
| `WarhammerActiveEffectModel` | AE data: script storage, zone effect config |
| `WarhammerMessageModel` | Base chat message model |
| `WarhammerTestMessageModel` | Test result message data |

## Component Model Classes

Composable sub-schemas used inside actor/item models via `EmbeddedDataField`:

| Class | Purpose |
|-------|---------|
| `ListModel` | Ordered list of embedded documents |
| `SingletonItemModel` | Reference to a single owned item |
| `DocumentReferenceModel` | UUID pointer to any Foundry document |
| `DeferredReferenceModel` | Lazy-resolved document reference |
| `DiffReferenceModel` | Reference with override diff |
| `ChoiceModel` | Choice-tree data (chargen/advancement) |

## Socket Delegation Pattern

Non-GM actions that require GM authority use:
```javascript
warhammer.apps.SocketHandlers.call("methodName", data, "GM");
```
The GM client executes the method. Modules register handlers via `WarhammerModuleInitializer`.

## Custom Elements

Registered globally by the library:
- `<filter-state>` — `FilterStateElement` — tri-state filter button
- `<warhammer-checkbox>` — `CheckboxElement` — styled checkbox

## Source Layout

```
src/
  warhammer-lib.js      Entry point; populates warhammer global
  document/             actor.js, item.js, effect.js, message.js, table.js
  model/                base.js, actor.js, item.js, effect.js, message.js, test.js
  model/components/     list.js, singleton-item.js, reference.js, choices.js
  apps/                 Dialogs, roll dialogs, editors, browsers, sheet bases
  apps/browser/         compendium-browser.mjs
  sheets/               actor.js (V2 base), item.js (V2 base), effect.js
  hooks/                hooks.js (aggregator), plus per-concern files
  elements/             filter-state.mjs, checkbox.mjs
  modules/              bug-report.js, module-initialization.js
  system/               config.js, commands.js, script.js, test.js
  util/                 socket-handlers.js, token-helpers.js, area-template.js,
                        utility.js, sheet-helpers.js, overrides.js, context-menu.js
  styles/               warhammer.scss (bundled via postcss plugin)
```
