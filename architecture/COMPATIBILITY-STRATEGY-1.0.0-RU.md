# OzvyxScript — Compatibility Strategy 1.0.0

**Статус:** принятая политика релизов. Это нормативные правила проекта; автоматизация отдельных процедур будет добавляться постепенно.

## 1. Базовый принцип

После объявления `1.0.0` стабильным языковая грамматика, документированная runtime-семантика и публичный API образуют совместимый контракт. Для линии `1.x` нельзя без явного major перехода менять значение существующего корректного исходного кода, публичный API, формат package/module exports или обязательные требования к Runtime.

Для `1.0.0 Release` публичный контракт зафиксирован в `spec/` и `architecture/RELEASE-DECISIONS-1.0.0.md`. Неопределённое или случайное поведение нельзя автоматически превращать в обязательную гарантию.

## 2. SemVer

Формат: `MAJOR.MINOR.PATCH`.

- `PATCH`: исправления дефектов, security fixes, документация и диагностика без намеренного изменения публичного поведения совместимых программ.
- `MINOR`: обратно совместимые возможности, новые built-ins/modules/API, новые синтаксические формы, новые CLI options по умолчанию не меняющие старое поведение.
- `MAJOR`: breaking changes языка, runtime, API, CLI, module resolution, package metadata contract или минимальной поддерживаемой платформы.

Pre-release identifiers (`-alpha.N`, `-beta.N`, `-rc.N`) используются для кандидатов до стабильного выпуска. Build metadata (`+...`) не влияет на SemVer precedence.

## 3. PATCH — допустимые изменения

Примеры:

- Исправление сбоя, при котором программа, корректная согласно принятой спецификации, работает неверно.
- Исправление утечки ресурсов или security issue без изменения разрешённой семантики.
- Более точные сообщения об ошибках при сохранении типа/условия отказа.
- Внутренние оптимизации при доказанной эквивалентности результатов, side effects и ошибок.
- Обновление документации, CI и тестов.

**Важное исключение:** исправление ранее существовавшего поведения может быть breaking, если оно меняет поведение программ, которые реально использовали это поведение. Нельзя оправдать произвольное изменение словами «это был баг». Для таких случаев нужен impact analysis, migration guidance и, при существенном влиянии, MINOR с opt-in/compat mode или MAJOR.

## 4. MINOR — допустимые изменения

- Новые syntax constructs, не переинтерпретирующие существующий source.
- Новые Standard Library functions/modules и новые CLI subcommands.
- Новые публичные API exports, не меняющие существующие сигнатуры.
- Новые opt-in runtime profiles или experimental feature flags.
- Улучшения debugger/profiler/LSP.

Нужно избегать keyword additions, которые делают ранее допустимые identifiers недопустимыми. В текущем ASCII-идентификаторном языке любое добавление reserved word потенциально конфликтует с user code; перед добавлением требуется source corpus scan и, возможно, escaped identifier/namespace alternative.

## 5. MAJOR — breaking changes

- Удаление/переименование keywords или операторов.
- Изменение precedence/associativity.
- Смена семантики `let`, `const`, `return`, loops, truthiness, equality или string indexing.
- Изменение типа/значения результата существующего API.
- Изменение module resolution, export visibility или cache semantics.
- Удаление встроенной функции или смена её сигнатуры.
- Изменение constructor namespace Choice, если старые вызовы перестают работать.
- Изменение default security profile так, что существующие scripts теряют доступ к API.
- Повышение минимальной версии Node.js, если поддержка старого Node входит в публичный контракт.

## 6. Изменения Beta → Release 1.0.0

Beta остаётся исходной контрольной базой. Release фиксирует новый контракт и содержит ограниченный перечень намеренных несовместимостей, описанных в `BREAKING-CHANGES.md` и миграционных руководствах. Это не разрешает произвольные изменения: каждое отклонение должно быть перечислено в Release Notes и migration note.

Особенно важно различать:

1. GitHub Release prerelease flag;
2. SemVer string в `package.json`;
3. npm registry version, если пакет опубликован.

В полученном архиве `package.json` уже содержит `1.0.0`, `README.md` тоже показывает `1.0.0`; prerelease suffix в этих файлах не найден. Перед npm publish необходимо проверить registry и не пытаться перезаписать уже опубликованную версию — npm versions обычно immutable. Если `1.0.0` уже занята, потребуется выбрать другой согласованный release flow, а не маскировать повторную публикацию.

## 7. Experimental Features

Предлагаемый контракт:

- Experimental-функция не входит в стабильную гарантию совместимости.
- Она должна быть выключена по умолчанию и требовать явного opt-in (CLI flag, Interpreter option или source-level feature declaration — формат ещё предстоит выбрать).
- Имя, версия, ограничения, known issues и способ включения описываются в docs.
- Experimental API не должно попадать в обычный `std` namespace без маркировки.
- Удаление/изменение experimental feature возможно в MINOR, но обязательно фиксируется в release notes.
- Feature flags должны быть детерминированы и отображаться в diagnostics/build metadata.

Не следует объявлять experimental статусом уже существующую стабильную конструкцию задним числом без объяснения.

## 8. Deprecation Policy

Предлагаемые стадии:

1. **Active** — поддерживаемая функция.
2. **Deprecated** — остаётся рабочей, но появляется предупреждение с альтернативой и датой/версией.
3. **Removal scheduled** — удаление запланировано не ранее следующего MAJOR, за исключением security emergency.
4. **Removed** — удалена в MAJOR; migration guide обязателен.

Для каждой deprecation записи обязательны: symbol/syntax, first deprecated version, reason, replacement, warnings, earliest removal version, migration recipe.

Пока warning subsystem не существует. На первом шаге достаточно структурированного registry в docs и release metadata; позднее добавить compiler/runtime warnings. Warnings не должны менять exit code без отдельного решения.

## 9. Migration Tools

Целевой migration tool должен иметь:

- `ozvyx migrate --from X --to Y` или согласованный эквивалент;
- dry-run по умолчанию;
- diff preview;
- backup / no in-place overwrite без явного указания;
- точные source ranges;
- отчёт о преобразованных, пропущенных и неоднозначных местах;
- exit codes для complete / partial / failed migration;
- idempotent behavior;
- tests на fixture corpus старых версий.

Автоматически преобразовывать только однозначные механические изменения. При semantic ambiguity инструмент должен выдавать manual action, а не угадывать.

## 10. Compatibility test policy

На каждый релиз:

- frozen beta corpus;
- previous stable release corpus;
- current documentation examples;
- package API tests;
- module import/export fixtures;
- error/edge-case fixtures;
- supported Node.js version matrix.

Сравниваются output, return values, errors, side effects, module cache behavior и public exports. Golden outputs нельзя автоматически обновлять при failing test: изменение expected result требует review и ADR/reference update.

## 11. Release gating

Release `1.0.0` не публикуется, пока:

1. Founder утвердил Open Questions, влияющие на публичный контракт.
2. RU/EN specification совпадает по смыслу.
3. Regression baseline + расширенный release suite проходят.
4. Smoke test npm package выполнен в чистом проекте.
5. Node.js minimum version проверена.
6. CLI exit codes и package exports проверены.
7. Known limitations/security boundary явно описаны.
8. CHANGELOG и migration notes подготовлены.
9. npm version availability/ownership проверена отдельно.
10. Отчёт release candidate с точным commit SHA и checksum архивов подтверждён.

## 12. Принятые политики

- PATCH/MINOR/MAJOR классификация из разделов 3–5 принята.
- Beta → Release изменения перечисляются явно в migration guide и changelog. Отдельный runtime Beta compatibility mode не поставляется.
- Experimental features должны быть явно opt-in и не входят в стабильные гарантии; в 1.0.0 experimental feature flags не реализованы.
- Deprecated API нельзя удалять до следующего MAJOR; предупреждения появятся только после реализации warning subsystem.
- Migration tools должны иметь dry-run, backup, diff и отчёт; CLI-команда миграции в 1.0.0 не реализована.
- Node.js `>=20` остаётся опубликованным engine range; CI matrix добавлена для Node.js 20/22/24, но локально подтверждена только среда Node.js 22.16.0.
