# Architecture

## Package Dependency Graph

```
warhammer-library  (warhammer-lib)
    ↑
    ├── wfrp4e          (game system)
    ├── impmal          (game system)
    └── oldworld        (game system)

token-action-hud   (third-party core)
    ↑
    ├── token-action-hud-impmal   (owned adapter)
    └── token-action-hud-wfrp4e  (adapter, fork of Foundry-Workshop)

wfrp4e
    ↑
    ├── wfrp4e-pursuits     (module — extends wfrp4e commands + hooks)
    └── wfrp4e-borderlands  (module — region generator)

foundryvtt-test-framework   (npm package, dev dependency)
    ↑
    ├── wfrp4e-pursuits
    ├── token-action-hud-impmal
    └── token-action-hud-wfrp4e   (not on master)
```

Each package is an independent git submodule. The library is a Foundry VTT library module (not playable), loaded before any system.

---

## Inheritance Chains

### Document Classes

```
Foundry Actor
  └── WarhammerActor          (warhammer-library)
        └── ActorWFRP4e       (wfrp4e)

Foundry Item
  └── WarhammerItem           (warhammer-library)
        └── ItemWFRP4e        (wfrp4e)

Foundry ActiveEffect
  └── WarhammerActiveEffect   (warhammer-library)
        └── ActiveEffectWFRP4e (wfrp4e)

Foundry ChatMessage
  └── WarhammerChatMessage    (warhammer-library)
        └── ChatMessageWFRP4e (wfrp4e)
```

### Data Models

```
Foundry DataModel
  └── BaseWarhammerModel      (warhammer-library)
        ├── BaseWarhammerActorModel
        │     └── BaseActorModel       (wfrp4e)
        │           ├── CharacterModel
        │           ├── NPCModel
        │           ├── CreatureModel
        │           └── VehicleModel
        └── BaseWarhammerItemModel
              └── (per-item models: WeaponModel, SkillModel, …)
```

### Sheet Classes

```
Foundry ActorSheet (Application V2)
  └── WarhammerActorSheetV2   (warhammer-library)
        └── ActorSheetWFRP4e  (wfrp4e base)
              ├── ActorSheetWFRP4eCharacter
              ├── ActorSheetWFRP4eNPC
              ├── ActorSheetWFRP4eCreature
              └── ActorSheetWFRP4eVehicle
```

---

## How Child Systems Extend the Library

1. **Document classes**: extend `WarhammerActor`, `WarhammerItem`, etc. and override methods as needed. Registered at `init` via `CONFIG.Actor.documentClass = ActorWFRP4e`.
2. **Data models**: extend `BaseWarhammerActorModel` / `BaseWarhammerItemModel`, call `super.defineSchema()` and merge system-specific fields. Registered via `CONFIG.Actor.dataModels[type] = ModelClass`.
3. **Sheets**: extend `WarhammerActorSheetV2` / `WarhammerItemSheetV2`. Registered via `Actors.registerSheet()`.
4. **Config**: merge system-specific entries into `CONFIG.WFRP4E` at init.
5. **Hooks**: call `warhammer.apps.SocketHandlers` for GM-delegated operations; listen to `wfrp4e:rollTest` etc. for system events.

---

## wfrp4e-pursuits — Integration Points

- Registers `/pursuit` command via `game.wfrp4e.commands.add()` at `setup` hook.
- Reads actor `Move` characteristic from `actor.system.characteristics.m.value`.
- Triggers skill tests via `actor.setupSkill(skillName, options)`.
- Delegates `message.update()` to GM via `warhammer.apps.SocketHandlers.call("updateMessage", …, "GM")`.
- See [wfrp4e-pursuits.md](wfrp4e-pursuits.md) for full state machine and data shapes.

---

## token-action-hud-impmal — Integration Points

- Runs entirely inside the `tokenActionHudCoreApiReady` hook (TAH Core base classes don't exist before it).
- Reads actor data from `actor.system` (ImpMal data model paths).
- Dispatches rolls via `actor.setupCharacteristicTest()`, `actor.setupWeaponTest()`, etc.
- See [token-action-hud-impmal.md](token-action-hud-impmal.md) for encoded action values and group definitions.
