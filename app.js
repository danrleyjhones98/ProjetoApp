const STORAGE_KEY = "conferencia_madeiras_v1";
const SYNC_CONFIG_KEY = "conferencia_madeiras_sync_config_v1";
const SYNC_METADATA_KEY = "conferencia_madeiras_sync_metadata_v1";
const SAME_ORIGIN_SYNC_ENDPOINT = "same-origin";
const SYNC_POLL_INTERVAL_MS = 5000;
const BOX_MODEL_VALUE_PREFIX = "box-model:";
const BOX_ENTRY_VALUE_PREFIX = "box-entry:";
const LEGACY_TYPE_VALUE_PREFIX = "legacy-type:";
const BOX_NUMBERS = Array.from({ length: 36 }, (_, index) => index + 1);
const IMPORTED_CSV_DATA_VERSION = 6;
const RESTORED_CATALOG_CLIENTS = [
"ARIELLE",
"BRASKEM",
"DIVERSOS",
"ELIANE",
"ELIZABETH",
"INTERLANDIA",
"MACAIBA",
"MADEREIRA",
"PBR",
"POINTER",
"PREGOS",
"QUARTZOLIT",
"REALLY",
"VEXA"
];
const RESTORED_CATALOG_MEASURES = [
"0,94 x 0,94",
"1,05 x 1,25",
"1,05x0,07x0,015",
"1,05x0,08x0,015",
"1,05x0,08x0,04",
"1,05x0,09x0,043",
"1,1 x 1,1",
"1,15 x 1,15",
"1,15x0,075x0,035",
"1,15x0,07x0,015",
"1,15x0,07x0,03",
"1,15x0,07x0,035",
"1,1x0,075x0,035",
"1,1x0,07x0,015",
"1,1x0,07x0,019",
"1,1x0,07x0,025",
"1,1x0,08x0,039",
"1,1x2,2x0,01",
"1,1x2,2x0,012",
"1,1x2,2x0,014",
"1,1x2,2x0,017",
"1,2 x 1",
"1,2 x 1,1",
"1,25 x 1,05",
"1,25 x 1,1",
"1,25x0,07x0,015",
"1,2x0,07x0,015",
"1,2x0,08x0,04",
"1,2x0,12x0,04",
"1,2x1,07x0,015",
"1,3 x 1,1",
"1x0,07x0,015",
"1x0,07x0,019",
"1x0,07x0,02",
"1x0,07x0,04",
"1x0,09x0,043",
"2,3x0,07x0,015",
"2,4x0,07x0,035",
"2,4x0,07x0,07",
"3x0,15x0,019",
"3x0,25x0,019",
"3x0,3x0,019"
];
const LEGACY_CLIENT_MEASURE_PRESETS_TO_REMOVE = [
{ client: "ARIELLE", itemType: "Barrote", measure: "2,4x0,07x0,035" },
{ client: "BRASKEM", itemType: "Pallet", measure: "1,1 x 1,1" },
{ client: "BRASKEM", itemType: "Régua", measure: "1,1x0,07x0,019" },
{ client: "BRASKEM", itemType: "Barrote", measure: "1,1x0,08x0,039" },
{ client: "BRASKEM", itemType: "Régua", measure: "1x0,07x0,019" },
{ client: "DIVERSOS", itemType: "Régua", measure: "1,1x0,07x0,025" },
{ client: "ELIANE", itemType: "Barrote", measure: "1,05x0,08x0,04" },
{ client: "ELIZABETH", itemType: "Barrote", measure: "1,05x0,09x0,043" },
{ client: "ELIZABETH", itemType: "Régua", measure: "1,1x0,07x0,019" },
{ client: "ELIZABETH", itemType: "Régua", measure: "1,25x0,07x0,015" },
{ client: "POINTER", itemType: "Régua", measure: "1,05x0,07x0,015" },
{ client: "POINTER", itemType: "Pallet", measure: "1,15 x 1,15" },
{ client: "POINTER", itemType: "Régua", measure: "1,15x0,07x0,015" },
{ client: "POINTER", itemType: "Barrote", measure: "1,15x0,07x0,03" },
{ client: "REALLY", itemType: "Barrote", measure: "1,1x0,075x0,035" }
];
const IMPORTED_CSV_DATA = {
client: "Cliente Padrão",
itemType: "Régua",
measure: "medida exclusiva teste",
record: {
id: "csv-conferencia-2026-11-27-box-1",
cliente: "Cliente Padrão",
tipoItem: "Régua",
medida: "medida exclusiva teste",
qtdPacotes: 2,
qtdPorPacote: 750,
qtdLinhasPorPacote: 15,
qtdColunasPorPacote: 50,
qtdTotalContada: 1500,
dataRecebimento: "2026-11-26",
dataConferencia: "2026-11-27",
boxId: "number-1",
boxNumber: 1
}
};

function createDefaultBoxes() {
return BOX_NUMBERS.map((number) => ({
id: `number-${number}`,
name: `Box ${number}`,
number
}));
}

const DEFAULT_STATE = {
boxes: createDefaultBoxes(),
clientes: [
"Cliente Padrão",
"Construtora Litoral",
"Depósito Central"
],
tipos: [
"Régua",
"Barrote",
"Linha Mista",
"Palete PBR",
"Pallet",
"Tábua"
],
medidas: [
"1,10 x 0,07 x 0,019",
"0,80 x 0,07 x 0,019",
"5,0 x 9,0 x 1,0",
"1,20 x 1,00"
],
registros: [],
movimentacoes: [],
lancamentosFinanceiros: [],
itensEstoque: [],
modelosBox: [],
receitasProducao: [],
capacidadesCarga: []
};

let state = loadState();
let syncConfig = loadSyncConfig();
let syncMetadata = loadSyncMetadata();
let manualTotalOverride = false;
let syncTimer;
let syncInProgress = false;
let applyingRemoteState = false;
let lastBackgroundSyncError = "";
let editingClientMeasure = null;

function createDefaultState() {
return applyImportedCsvData({
boxes: createDefaultBoxes(),
clientes: [...DEFAULT_STATE.clientes],
tipos: [...DEFAULT_STATE.tipos],
medidas: [...DEFAULT_STATE.medidas],
medidasPorTipo: createMeasuresByType(DEFAULT_STATE.tipos, DEFAULT_STATE.medidas),
medidasPadraoPorClienteETipo: Object.create(null),
medidasPorClienteETipo: Object.create(null),
medidasPorCliente: Object.create(null),
bundledDataVersion: 0,
registros: [],
movimentacoes: [],
lancamentosFinanceiros: [],
itensEstoque: [],
modelosBox: [],
receitasProducao: [],
capacidadesCarga: []
});
}

function createMeasuresByType(types, measures) {
const measuresByType = Object.create(null);
types.forEach((type) => {
measuresByType[type] = [...measures];
});
return measuresByType;
}

function addMeasureToTypes(measuresByType, measure) {
const nextMeasuresByType = Object.create(null);
Object.keys(measuresByType).forEach((itemType) => {
const typeMeasures = [...measuresByType[itemType]];
if (!typeMeasures.some((item) => item.toLocaleLowerCase("pt-BR") === measure.toLocaleLowerCase("pt-BR"))) {
typeMeasures.push(measure);
}
nextMeasuresByType[itemType] = typeMeasures;
});
return nextMeasuresByType;
}

function cloneMeasuresByClientAndType(source) {
const result = Object.create(null);
Object.keys(source).forEach((client) => {
const clientTypes = Object.create(null);
Object.keys(source[client]).forEach((itemType) => {
clientTypes[itemType] = [...source[client][itemType]];
});
result[client] = clientTypes;
});
return result;
}

function cloneClientTypeDefaults(source) {
const result = Object.create(null);
Object.keys(source).forEach((client) => {
result[client] = Object.assign(Object.create(null), source[client]);
});
return result;
}

function formatMeasureSpacing(measure) {
return measure.replace(/(\d)\s*[xX×]\s*(?=\d)/g, "$1 x ");
}

function normalizeMeasureSpacing(sourceState) {
const normalizeMeasures = (measures) => [...new Set(measures.map(formatMeasureSpacing))];
const normalizeMeasureMap = (source) => {
const result = Object.create(null);
Object.keys(source).forEach((key) => {
result[key] = normalizeMeasures(source[key]);
});
return result;
};
const measuresByClientAndType = Object.create(null);
Object.keys(sourceState.medidasPorClienteETipo).forEach((client) => {
const types = Object.create(null);
Object.keys(sourceState.medidasPorClienteETipo[client]).forEach((itemType) => {
types[itemType] = normalizeMeasures(sourceState.medidasPorClienteETipo[client][itemType]);
});
measuresByClientAndType[client] = types;
});
const defaultsByClientAndType = Object.create(null);
Object.keys(sourceState.medidasPadraoPorClienteETipo).forEach((client) => {
const types = Object.create(null);
Object.keys(sourceState.medidasPadraoPorClienteETipo[client]).forEach((itemType) => {
types[itemType] = formatMeasureSpacing(sourceState.medidasPadraoPorClienteETipo[client][itemType]);
});
defaultsByClientAndType[client] = types;
});

return {
...sourceState,
medidas: normalizeMeasures(sourceState.medidas),
medidasPorTipo: normalizeMeasureMap(sourceState.medidasPorTipo),
medidasPorCliente: normalizeMeasureMap(sourceState.medidasPorCliente),
medidasPorClienteETipo: measuresByClientAndType,
medidasPadraoPorClienteETipo: defaultsByClientAndType,
registros: sourceState.registros.map((record) => ({
...record,
medida: formatMeasureSpacing(record.medida)
})),
itensEstoque: sourceState.itensEstoque.map((item) => ({
...item,
medida: formatMeasureSpacing(item.medida)
})),
receitasProducao: sourceState.receitasProducao.map((recipe) => ({
...recipe,
componentes: recipe.componentes.map((component) => ({
...component,
medida: formatMeasureSpacing(component.medida)
}))
}))
};
}

function formatClientName(name) {
const characters = Array.from(name.trim().toLocaleLowerCase("pt-BR"));
if (characters.length === 0) return "";
characters[0] = characters[0].toLocaleUpperCase("pt-BR");
return characters.join("");
}

function normalizeClientNames(sourceState) {
const normalizedNames = new Map();
const normalizeName = (name) => {
if (!normalizedNames.has(name)) normalizedNames.set(name, formatClientName(name));
return normalizedNames.get(name);
};
const measuresByClient = Object.create(null);
Object.keys(sourceState.medidasPorCliente || {}).forEach((client) => {
const normalizedClient = normalizeName(client);
measuresByClient[normalizedClient] = [
...new Set([...(measuresByClient[normalizedClient] || []), ...sourceState.medidasPorCliente[client]])
];
});

const measuresByClientAndType = Object.create(null);
Object.keys(sourceState.medidasPorClienteETipo || {}).forEach((client) => {
const normalizedClient = normalizeName(client);
const typeMeasures = measuresByClientAndType[normalizedClient] || Object.create(null);
Object.keys(sourceState.medidasPorClienteETipo[client]).forEach((itemType) => {
typeMeasures[itemType] = [
...new Set([
...(typeMeasures[itemType] || []),
...sourceState.medidasPorClienteETipo[client][itemType]
])
];
});
measuresByClientAndType[normalizedClient] = typeMeasures;
});

const defaultsByClientAndType = Object.create(null);
Object.keys(sourceState.medidasPadraoPorClienteETipo || {}).forEach((client) => {
const normalizedClient = normalizeName(client);
const typeDefaults = defaultsByClientAndType[normalizedClient] || Object.create(null);
Object.keys(sourceState.medidasPadraoPorClienteETipo[client]).forEach((itemType) => {
if (!Object.prototype.hasOwnProperty.call(typeDefaults, itemType)) {
typeDefaults[itemType] = sourceState.medidasPadraoPorClienteETipo[client][itemType];
}
});
defaultsByClientAndType[normalizedClient] = typeDefaults;
});

return {
...sourceState,
clientes: [...new Set(sourceState.clientes.map(normalizeName))],
medidasPorCliente: measuresByClient,
medidasPorClienteETipo: measuresByClientAndType,
medidasPadraoPorClienteETipo: defaultsByClientAndType,
registros: sourceState.registros.map((record) => ({
...record,
cliente: normalizeName(record.cliente)
})),
receitasProducao: sourceState.receitasProducao.map((recipe) => ({
...recipe,
cliente: normalizeName(recipe.cliente)
})),
capacidadesCarga: (sourceState.capacidadesCarga || []).map((capacity) => ({
...capacity,
cliente: normalizeName(capacity.cliente)
}))
};
}

function getMeasuresByClient(measuresByClientAndType) {
const result = Object.create(null);
Object.keys(measuresByClientAndType).forEach((client) => {
const measures = new Set();
Object.keys(measuresByClientAndType[client]).forEach((itemType) => {
measuresByClientAndType[client][itemType].forEach((measure) => measures.add(measure));
});
if (measures.size > 0) result[client] = [...measures];
});
return result;
}

function getAvailableMeasures(client, itemType) {
const assignedMeasures = client && itemType
? state.medidasPorClienteETipo[client]?.[itemType] || []
: [];
return assignedMeasures.length ? assignedMeasures : state.medidas;
}

function loadState() {
let raw;
try {
raw = localStorage.getItem(STORAGE_KEY);
} catch (error) {
console.error("Não foi possível ler os dados locais.", error);
showToast("Não foi possível acessar o armazenamento local deste navegador.");
return createDefaultState();
}
if (!raw) return createDefaultState();

try {
const normalized = normalizeState(JSON.parse(raw), DEFAULT_STATE);
const upgraded = applyImportedCsvData(normalized);
if (JSON.stringify(upgraded) !== raw) {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
} catch (error) {
console.error("Não foi possível salvar a atualização inicial dos dados neste aparelho.", error);
showToast("Os dados foram carregados, mas não puderam ser salvos neste aparelho.");
}
}
return upgraded;
} catch (error) {
console.error("Os dados locais não puderam ser carregados.", error);
showToast("Os dados locais estão inválidos. Use um backup para restaurá-los.");
return createDefaultState();
}
}

function applyImportedCsvData(sourceState) {
if (sourceState.bundledDataVersion >= IMPORTED_CSV_DATA_VERSION) {
return normalizeClientNames(normalizeMeasureSpacing(sourceState));
}

const imported = IMPORTED_CSV_DATA;
const nextMeasuresByType = Object.create(null);
const restoreCatalog = sourceState.bundledDataVersion < 5;
if (restoreCatalog) {
const itemTypes = new Set([
...Object.keys(sourceState.medidasPorTipo),
...sourceState.tipos,
imported.itemType
]);
itemTypes.forEach((itemType) => {
nextMeasuresByType[itemType] = [...RESTORED_CATALOG_MEASURES];
});
} else {
Object.keys(sourceState.medidasPorTipo).forEach((itemType) => {
nextMeasuresByType[itemType] = [...sourceState.medidasPorTipo[itemType]];
});
}

const measuresByClientAndType = cloneMeasuresByClientAndType(sourceState.medidasPorClienteETipo);
const defaultMeasuresByClientAndType = cloneClientTypeDefaults(sourceState.medidasPadraoPorClienteETipo);
if (sourceState.bundledDataVersion >= 5) {
LEGACY_CLIENT_MEASURE_PRESETS_TO_REMOVE.forEach(({ client, itemType, measure }) => {
const clientTypes = measuresByClientAndType[client];
if (clientTypes && clientTypes[itemType]) {
const remainingMeasures = clientTypes[itemType].filter((assignedMeasure) => assignedMeasure !== measure);
if (remainingMeasures.length > 0) clientTypes[itemType] = remainingMeasures;
else delete clientTypes[itemType];
if (Object.keys(clientTypes).length === 0) delete measuresByClientAndType[client];
}

const clientDefaults = defaultMeasuresByClientAndType[client];
if (clientDefaults && clientDefaults[itemType] === measure) {
delete clientDefaults[itemType];
if (Object.keys(clientDefaults).length === 0) delete defaultMeasuresByClientAndType[client];
}
});
}

Object.keys(measuresByClientAndType).forEach((client) => {
Object.keys(measuresByClientAndType[client]).forEach((itemType) => {
const assignedMeasures = measuresByClientAndType[client][itemType]
.filter((measure) => (nextMeasuresByType[itemType] || []).includes(measure));
if (assignedMeasures.length > 0) measuresByClientAndType[client][itemType] = assignedMeasures;
else delete measuresByClientAndType[client][itemType];

const clientDefaults = defaultMeasuresByClientAndType[client];
if (clientDefaults && !assignedMeasures.includes(clientDefaults[itemType])) {
delete clientDefaults[itemType];
}
});
if (Object.keys(measuresByClientAndType[client]).length === 0) delete measuresByClientAndType[client];
});

Object.keys(defaultMeasuresByClientAndType).forEach((client) => {
if (Object.keys(defaultMeasuresByClientAndType[client]).length === 0) delete defaultMeasuresByClientAndType[client];
});
const measuresByClient = getMeasuresByClient(measuresByClientAndType);

const recordAlreadyImported = sourceState.registros.some((record) =>
record.cliente === imported.record.cliente &&
record.tipoItem === imported.record.tipoItem &&
record.medida === imported.record.medida &&
Number(record.qtdPacotes) === imported.record.qtdPacotes &&
Number(record.qtdPorPacote) === imported.record.qtdPorPacote &&
Number(record.qtdTotalContada) === imported.record.qtdTotalContada &&
record.dataRecebimento === imported.record.dataRecebimento &&
record.dataConferencia === imported.record.dataConferencia &&
(record.boxId === imported.record.boxId || record.boxNumber === imported.record.boxNumber)
);
const nextRecords = [...sourceState.registros];
if (!recordAlreadyImported) {
const recordId = nextRecords.some((record) => record.id === imported.record.id)
? createEntryId("csv-conferencia")
: imported.record.id;
nextRecords.unshift({ ...imported.record, id: recordId });
}

return normalizeClientNames(normalizeMeasureSpacing({
...sourceState,
clientes: restoreCatalog ? [...RESTORED_CATALOG_CLIENTS] : [...sourceState.clientes],
tipos: sourceState.tipos.includes(imported.itemType)
? [...sourceState.tipos]
: [...sourceState.tipos, imported.itemType],
medidas: restoreCatalog ? [...RESTORED_CATALOG_MEASURES] : [...sourceState.medidas],
medidasPorTipo: nextMeasuresByType,
medidasPadraoPorClienteETipo: defaultMeasuresByClientAndType,
medidasPorClienteETipo: measuresByClientAndType,
medidasPorCliente: measuresByClient,
registros: nextRecords,
bundledDataVersion: IMPORTED_CSV_DATA_VERSION
}));
}

function normalizeState(candidate, fallback) {
if (!candidate || typeof candidate !== "object" || !Array.isArray(candidate.registros)) {
throw new Error("O backup não contém uma lista de registros válida.");
}
const bundledDataVersion = candidate.bundledDataVersion === undefined
? 0
: candidate.bundledDataVersion;
if (!Number.isSafeInteger(bundledDataVersion) || bundledDataVersion < 0) {
throw new Error("A versão dos dados importados é inválida.");
}

const boxes = normalizeBoxes(candidate.boxes);
const listKeys = ["clientes", "tipos", "medidas"];
for (const key of listKeys) {
if (candidate[key] !== undefined &&
(!Array.isArray(candidate[key]) || !candidate[key].every((item) => typeof item === "string"))) {
throw new Error(`A lista "${key}" é inválida.`);
}
}

const validRecords = candidate.registros.every((record) =>
record &&
typeof record === "object" &&
typeof record.id === "string" &&
typeof record.cliente === "string" &&
typeof record.tipoItem === "string" &&
typeof record.medida === "string" &&
(record.modeloBoxId === undefined || typeof record.modeloBoxId === "string") &&
(record.boxId === undefined || (
typeof record.boxId === "string" &&
boxes.some((box) => box.id === record.boxId) &&
record.modeloBoxId === undefined
)) &&
(record.dataRecebimento === undefined || record.dataRecebimento === "" || isValidISODate(record.dataRecebimento)) &&
(record.boxNumber === undefined || (
Number.isInteger(record.boxNumber) &&
record.boxNumber >= 1 &&
record.boxNumber <= 36 &&
record.modeloBoxId === undefined &&
(record.boxId === undefined || record.boxId === `number-${record.boxNumber}`)
)) &&
typeof record.dataConferencia === "string" &&
(record.conferente === undefined || typeof record.conferente === "string") &&
(record.qtdTotalManual === undefined || typeof record.qtdTotalManual === "boolean") &&
Number.isFinite(Number(record.qtdPacotes)) &&
Number.isFinite(Number(record.qtdPorPacote)) &&
Number.isFinite(Number(record.qtdTotalContada)) &&
Number(record.qtdPacotes) >= 0 &&
Number(record.qtdPorPacote) >= 0 &&
Number(record.qtdTotalContada) >= 0 &&
((record.qtdLinhasPorPacote === undefined && record.qtdColunasPorPacote === undefined) ||
(
Number.isSafeInteger(record.qtdLinhasPorPacote) &&
Number.isSafeInteger(record.qtdColunasPorPacote) &&
record.qtdLinhasPorPacote > 0 &&
record.qtdColunasPorPacote > 0 &&
record.qtdLinhasPorPacote * record.qtdColunasPorPacote === Number(record.qtdPorPacote)
))
);
if (!validRecords) throw new Error("Um ou mais registros do backup são inválidos.");

const inventoryItems = candidate.itensEstoque === undefined ? [] : candidate.itensEstoque;
if (!Array.isArray(inventoryItems) || !inventoryItems.every((item) =>
item &&
typeof item.id === "string" &&
typeof item.nome === "string" &&
["", "madeira", "pregos", "pallet", "box", "outro"].includes(item.categoria) &&
typeof item.unidade === "string" &&
typeof item.medida === "string"
)) {
throw new Error("Um ou mais itens de estoque são inválidos.");
}
const itemIds = new Set(inventoryItems.map((item) => item.id));
if (itemIds.size !== inventoryItems.length) throw new Error("Há itens de estoque com identificadores repetidos.");

const boxModels = candidate.modelosBox === undefined ? [] : candidate.modelosBox;
if (!Array.isArray(boxModels) || !boxModels.every((model) =>
model &&
typeof model.id === "string" &&
typeof model.nome === "string" &&
typeof model.itemId === "string" &&
itemIds.has(model.itemId) &&
inventoryItems.find((item) => item.id === model.itemId).categoria === "box" &&
Array.isArray(model.componentes) &&
model.componentes.length > 0 &&
model.componentes.every((component) =>
component &&
typeof component.itemId === "string" &&
itemIds.has(component.itemId) &&
inventoryItems.find((item) => item.id === component.itemId).categoria !== "box" &&
Number.isFinite(Number(component.quantidade)) &&
Number(component.quantidade) > 0
)
)) {
throw new Error("Um ou mais modelos de box são inválidos.");
}
const boxModelIds = new Set(boxModels.map((model) => model.id));
if (candidate.registros.some((record) =>
record.modeloBoxId && (
!boxModelIds.has(record.modeloBoxId) ||
record.tipoItem !== "Box" ||
record.boxNumber !== undefined ||
record.boxId !== undefined
)
)) {
throw new Error("Uma ou mais conferências fazem referência a modelos de box inválidos.");
}

const movements = candidate.movimentacoes === undefined ? [] : candidate.movimentacoes;
if (!Array.isArray(movements) || !movements.every((movement) =>
movement &&
typeof movement.id === "string" &&
["entrada", "saida"].includes(movement.operacao) &&
typeof movement.itemId === "string" &&
itemIds.has(movement.itemId) &&
Number.isFinite(Number(movement.quantidade)) &&
Number(movement.quantidade) > 0 &&
typeof movement.data === "string" &&
typeof movement.observacao === "string"
)) {
throw new Error("Uma ou mais movimentações de madeira são inválidas.");
}

const stockBalances = new Map();
movements.forEach((movement) => {
const direction = movement.operacao === "entrada" ? 1 : -1;
stockBalances.set(movement.itemId, (stockBalances.get(movement.itemId) || 0) + direction * Number(movement.quantidade));
});
if ([...stockBalances.values()].some((balance) => balance < 0)) {
throw new Error("O backup contém saídas maiores que as entradas de madeira.");
}

const financialEntries = candidate.lancamentosFinanceiros === undefined
? []
: candidate.lancamentosFinanceiros;
if (!Array.isArray(financialEntries) || !financialEntries.every((entry) =>
entry &&
typeof entry.id === "string" &&
["entrada", "saida"].includes(entry.operacao) &&
Number.isFinite(Number(entry.valor)) &&
Number(entry.valor) > 0 &&
typeof entry.data === "string" &&
typeof entry.descricao === "string"
)) {
throw new Error("Um ou mais lançamentos financeiros são inválidos.");
}
const cashBalanceInCents = financialEntries.reduce((balance, entry) =>
balance + (entry.operacao === "entrada" ? 1 : -1) * Math.round(Number(entry.valor) * 100), 0);
if (cashBalanceInCents < 0) throw new Error("O backup contém saídas maiores que as entradas financeiras.");

const productionRecipes = candidate.receitasProducao === undefined ? [] : candidate.receitasProducao;
if (!Array.isArray(productionRecipes) || !productionRecipes.every((recipe) =>
recipe &&
typeof recipe.id === "string" &&
recipe.id.trim() !== "" &&
typeof recipe.nome === "string" &&
recipe.nome.trim() !== "" &&
typeof recipe.cliente === "string" &&
Array.isArray(recipe.componentes) &&
recipe.componentes.length > 0 &&
recipe.componentes.every((component) =>
component &&
typeof component.tipoItem === "string" &&
typeof component.medida === "string" &&
typeof component.itemId === "string" &&
itemIds.has(component.itemId) &&
Number.isSafeInteger(component.quantidadePorPallet) &&
component.quantidadePorPallet > 0
)
)) {
throw new Error("Uma ou mais composições de produção são inválidas.");
}
const recipeIds = new Set(productionRecipes.map((recipe) => recipe.id));
if (recipeIds.size !== productionRecipes.length) {
throw new Error("Há composições de produção com identificadores repetidos.");
}
const loadCapacities = candidate.capacidadesCarga === undefined ? [] : candidate.capacidadesCarga;
if (!Array.isArray(loadCapacities) || !loadCapacities.every((capacity) =>
capacity &&
typeof capacity.cliente === "string" &&
capacity.cliente.trim() !== "" &&
Number.isSafeInteger(capacity.palletsPorCarga) &&
capacity.palletsPorCarga > 0
)) {
throw new Error("Uma ou mais capacidades de carga são inválidas.");
}
if (new Set(loadCapacities.map((capacity) => capacity.cliente)).size !== loadCapacities.length) {
throw new Error("Há capacidades de carga repetidas para o mesmo cliente.");
}

const types = candidate.tipos ? [...candidate.tipos] : [...fallback.tipos];
if (!types.some((type) => type.trim().toLocaleLowerCase("pt-BR") === "pallet")) {
types.push("Pallet");
}

const legacyMeasures = candidate.medidas ? [...candidate.medidas] : [...fallback.medidas];
const measuresByType = Object.create(null);
if (candidate.medidasPorTipo === undefined) {
types.forEach((type) => {
measuresByType[type] = [...legacyMeasures];
});
} else {
const source = candidate.medidasPorTipo;
if (!source || typeof source !== "object" || Array.isArray(source) ||
!Object.keys(source).every((type) =>
Array.isArray(source[type]) && source[type].every((measure) => typeof measure === "string")
)) {
throw new Error("A lista de medidas por tipo de item é inválida.");
}
Object.keys(source).forEach((type) => {
measuresByType[type] = [...source[type]];
});
types.forEach((type) => {
if (!Object.prototype.hasOwnProperty.call(measuresByType, type)) measuresByType[type] = [];
});
}
const allMeasures = [...legacyMeasures];
Object.keys(measuresByType).forEach((type) => {
measuresByType[type].forEach((measure) => {
if (!allMeasures.some((item) => item.toLocaleLowerCase("pt-BR") === measure.toLocaleLowerCase("pt-BR"))) {
allMeasures.push(measure);
}
});
});

const defaultMeasuresByClientAndType = Object.create(null);
const sourceClientDefaults = candidate.medidasPadraoPorClienteETipo;
if (sourceClientDefaults !== undefined) {
if (!sourceClientDefaults || typeof sourceClientDefaults !== "object" || Array.isArray(sourceClientDefaults) ||
!Object.keys(sourceClientDefaults).every((client) =>
sourceClientDefaults[client] &&
typeof sourceClientDefaults[client] === "object" &&
!Array.isArray(sourceClientDefaults[client]) &&
Object.keys(sourceClientDefaults[client]).every((type) =>
typeof sourceClientDefaults[client][type] === "string"
)
)) {
throw new Error("As medidas padrão por cliente e tipo de item são inválidas.");
}
Object.keys(sourceClientDefaults).forEach((client) => {
const typeDefaults = Object.create(null);
Object.keys(sourceClientDefaults[client]).forEach((type) => {
const measure = sourceClientDefaults[client][type];
if (measure && (!measuresByType[type] || !measuresByType[type].includes(measure))) {
throw new Error(`A medida padrão de "${client}" para "${type}" não está cadastrada nesse tipo.`);
}
if (measure) typeDefaults[type] = measure;
});
if (Object.keys(typeDefaults).length > 0) defaultMeasuresByClientAndType[client] = typeDefaults;
});
}

const measuresByClient = Object.create(null);
const sourceMeasuresByClient = candidate.medidasPorCliente;
if (sourceMeasuresByClient !== undefined) {
if (!sourceMeasuresByClient || typeof sourceMeasuresByClient !== "object" || Array.isArray(sourceMeasuresByClient) ||
!Object.keys(sourceMeasuresByClient).every((client) =>
Array.isArray(sourceMeasuresByClient[client]) &&
sourceMeasuresByClient[client].every((measure) => typeof measure === "string")
)) {
throw new Error("As medidas vinculadas aos clientes são inválidas.");
}
Object.keys(sourceMeasuresByClient).forEach((client) => {
const clientMeasures = [...new Set(sourceMeasuresByClient[client])];
clientMeasures.forEach((measure) => {
if (!allMeasures.some((item) => item.toLocaleLowerCase("pt-BR") === measure.toLocaleLowerCase("pt-BR"))) {
allMeasures.push(measure);
}
});
if (clientMeasures.length > 0) measuresByClient[client] = clientMeasures;
});
} else {
Object.keys(defaultMeasuresByClientAndType).forEach((client) => {
const clientMeasures = [...new Set(Object.values(defaultMeasuresByClientAndType[client]))];
if (clientMeasures.length > 0) measuresByClient[client] = clientMeasures;
});
}

const measuresByClientAndType = Object.create(null);
const sourceMeasuresByClientAndType = candidate.medidasPorClienteETipo;
if (sourceMeasuresByClientAndType === undefined) {
Object.keys(defaultMeasuresByClientAndType).forEach((client) => {
const typeMeasures = Object.create(null);
Object.keys(defaultMeasuresByClientAndType[client]).forEach((type) => {
typeMeasures[type] = [defaultMeasuresByClientAndType[client][type]];
});
measuresByClientAndType[client] = typeMeasures;
});
} else {
if (!sourceMeasuresByClientAndType || typeof sourceMeasuresByClientAndType !== "object" ||
Array.isArray(sourceMeasuresByClientAndType) ||
!Object.keys(sourceMeasuresByClientAndType).every((client) =>
sourceMeasuresByClientAndType[client] &&
typeof sourceMeasuresByClientAndType[client] === "object" &&
!Array.isArray(sourceMeasuresByClientAndType[client]) &&
Object.keys(sourceMeasuresByClientAndType[client]).every((type) =>
Array.isArray(sourceMeasuresByClientAndType[client][type]) &&
sourceMeasuresByClientAndType[client][type].every((measure) => typeof measure === "string")
)
)) {
throw new Error("As medidas atribuídas por cliente e tipo de item são inválidas.");
}
Object.keys(sourceMeasuresByClientAndType).forEach((client) => {
const typeMeasures = Object.create(null);
Object.keys(sourceMeasuresByClientAndType[client]).forEach((type) => {
const measures = [...new Set(sourceMeasuresByClientAndType[client][type])];
measures.forEach((measure) => {
if (!measuresByType[type] || !measuresByType[type].includes(measure)) {
throw new Error(`A medida "${measure}" não está cadastrada para o tipo "${type}".`);
}
});
if (measures.length > 0) typeMeasures[type] = measures;
});
if (Object.keys(typeMeasures).length > 0) measuresByClientAndType[client] = typeMeasures;
});
}
Object.keys(defaultMeasuresByClientAndType).forEach((client) => {
Object.keys(defaultMeasuresByClientAndType[client]).forEach((type) => {
const defaultMeasure = defaultMeasuresByClientAndType[client][type];
if (!(measuresByClientAndType[client]?.[type] || []).includes(defaultMeasure)) {
throw new Error(`A medida padrão de "${client}" para "${type}" não está atribuída.`);
}
});
});

return {
boxes,
clientes: candidate.clientes ? [...candidate.clientes] : [...fallback.clientes],
tipos: types,
medidas: allMeasures,
medidasPorTipo: measuresByType,
medidasPadraoPorClienteETipo: defaultMeasuresByClientAndType,
medidasPorClienteETipo: measuresByClientAndType,
medidasPorCliente: measuresByClient,
bundledDataVersion,
registros: candidate.registros.map((record) => (
record.boxNumber !== undefined && record.boxId === undefined
? { ...record, boxId: `number-${record.boxNumber}` }
: record
)),
movimentacoes: movements,
lancamentosFinanceiros: financialEntries,
itensEstoque: inventoryItems,
modelosBox: boxModels,
receitasProducao: productionRecipes,
capacidadesCarga: loadCapacities
};
}

function normalizeBoxes(candidateBoxes) {
if (candidateBoxes === undefined) return createDefaultBoxes();
if (!Array.isArray(candidateBoxes) || !candidateBoxes.every((box) =>
box &&
typeof box.id === "string" &&
box.id.trim() !== "" &&
typeof box.name === "string" &&
box.name.trim() !== "" &&
(box.number === undefined || box.number === null || (
Number.isInteger(box.number) &&
box.number >= 1 &&
box.number <= 36 &&
box.id === `number-${box.number}`
))
)) {
throw new Error("A lista de Boxes é inválida.");
}

const numberedBoxes = candidateBoxes.filter((box) => Number.isInteger(box.number));
if (new Set(numberedBoxes.map((box) => box.number)).size !== numberedBoxes.length) {
throw new Error("Há Boxes numerados duplicados.");
}
const customBoxes = candidateBoxes
.filter((box) => box.number === undefined || box.number === null)
.map((box) => ({ ...box, number: null }));
const boxes = [
...BOX_NUMBERS.map((number) =>
numberedBoxes.find((box) => box.number === number) || {
id: `number-${number}`,
name: `Box ${number}`,
number
}
),
...customBoxes
];

if (new Set(boxes.map((box) => box.id)).size !== boxes.length) {
throw new Error("Há Boxes com identificadores duplicados.");
}
const normalizedNames = boxes.map((box) => box.name.trim().toLocaleLowerCase("pt-BR"));
if (new Set(normalizedNames).size !== normalizedNames.length) {
throw new Error("Há Boxes com nomes duplicados.");
}
return boxes;
}

function saveState(nextState = state) {
try {
localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
scheduleAutoSync(nextState);
return true;
} catch (error) {
console.error("Não foi possível salvar os dados locais.", error);
showToast("Não foi possível salvar. Verifique o espaço e as permissões do navegador.");
return false;
}
}

function loadSyncConfig() {
try {
const config = JSON.parse(localStorage.getItem(SYNC_CONFIG_KEY));
if (!config || typeof config.endpoint !== "string" || typeof config.accessKey !== "string") return null;
return config;
} catch (error) {
console.error("A configuração de sincronização está inválida.", error);
return null;
}
}

function loadSyncMetadata() {
try {
const metadata = JSON.parse(localStorage.getItem(SYNC_METADATA_KEY));
if (!metadata || typeof metadata.endpoint !== "string" ||
typeof metadata.revision !== "string" || typeof metadata.snapshot !== "string") return null;
return metadata;
} catch (error) {
console.error("Os dados de controle da sincronização estão inválidos.", error);
return null;
}
}

function setSyncMetadata(metadata) {
try {
localStorage.setItem(SYNC_METADATA_KEY, JSON.stringify(metadata));
syncMetadata = metadata;
} catch (error) {
console.error("Não foi possível salvar o controle da sincronização.", error);
throw new Error("O servidor foi atualizado, mas não foi possível salvar o controle local da sincronização.");
}
}

function setSyncStatus(message, status = "offline") {
const badge = document.getElementById("status-badge");
if (!badge) return;
badge.textContent = message;
badge.className = `badge-${status}`;
badge.title = status === "online"
? "Dados sincronizados com o servidor configurado."
: status === "syncing"
? "Sincronização em andamento."
: status === "error"
? "Há dados locais que ainda não foram sincronizados."
: "Dados salvos localmente neste aparelho.";
const syncStatus = document.getElementById("sync-status");
if (syncStatus) syncStatus.textContent = message;
}

function isTemporaryCloudflareUrl(value) {
try {
const url = new URL(value);
return url.protocol === "https:" && url.hostname.endsWith(".trycloudflare.com");
} catch {
return false;
}
}

function saveSyncConfig(endpoint, accessKey) {
let parsedUrl;
try {
parsedUrl = new URL(endpoint);
} catch {
throw new Error("Informe um endereço válido para o servidor de sincronização.");
}
const isSecureEndpoint = parsedUrl.protocol === "https:";
const isSameOriginEndpoint = parsedUrl.origin === window.location.origin;
const isSameOriginLocalEndpoint = parsedUrl.protocol === "http:" &&
window.location.protocol === "http:" &&
isSameOriginEndpoint;
if ((!isSecureEndpoint && !isSameOriginLocalEndpoint) ||
  parsedUrl.pathname !== "/" || parsedUrl.search || parsedUrl.hash ||
  parsedUrl.username || parsedUrl.password) {
throw new Error("Use a URL HTTPS do serviço ou, no servidor local, o mesmo endereço HTTP deste app.");
}
if (accessKey.length < 32) throw new Error("A chave de acesso precisa ter pelo menos 32 caracteres.");

const config = {
endpoint: isSameOriginEndpoint ? SAME_ORIGIN_SYNC_ENDPOINT : parsedUrl.origin,
accessKey
};
try {
localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
} catch (error) {
console.error("Não foi possível guardar a configuração da sincronização.", error);
throw new Error("Não foi possível salvar a configuração neste aparelho.");
}
if (syncConfig && syncConfig.endpoint !== config.endpoint) {
const canKeepSyncMetadata = syncMetadata &&
syncMetadata.endpoint === syncConfig.endpoint &&
config.endpoint === SAME_ORIGIN_SYNC_ENDPOINT &&
(syncConfig.endpoint.startsWith("http://") ||
isTemporaryCloudflareUrl(syncConfig.endpoint) && isTemporaryCloudflareUrl(window.location.origin));
if (canKeepSyncMetadata) {
setSyncMetadata({ ...syncMetadata, endpoint: config.endpoint });
} else {
try {
localStorage.removeItem(SYNC_METADATA_KEY);
} catch (error) {
console.error("Não foi possível limpar a revisão da sincronização anterior.", error);
throw new Error("Não foi possível atualizar a configuração neste aparelho.");
}
syncMetadata = null;
}
}
syncConfig = config;
}

async function requestSyncApi(method, body) {
if (!syncConfig) throw new Error("Configure primeiro a sincronização segura.");
const endpoint = syncConfig.endpoint === SAME_ORIGIN_SYNC_ENDPOINT
? window.location.origin
: syncConfig.endpoint;
const response = await fetch(`${endpoint}/data`, {
method,
headers: {
Authorization: `Bearer ${syncConfig.accessKey}`,
...(body === undefined ? {} : { "Content-Type": "application/json" })
},
...(body === undefined ? {} : { body: JSON.stringify(body) })
});
let result;
try {
result = await response.json();
} catch {
throw new Error("A API de sincronização retornou uma resposta inválida.");
}
if (!response.ok) {
const error = new Error(result.error || `Falha na sincronização (HTTP ${response.status}).`);
error.status = response.status;
throw error;
}
return result;
}

function isDefaultAppState(candidate) {
return JSON.stringify(candidate) === JSON.stringify(createDefaultState());
}

function serializedState(candidate) {
return JSON.stringify(candidate);
}

async function writeCloudState(candidate, expectedRevision) {
const result = await requestSyncApi("PUT", { state: candidate, expectedRevision });
if (typeof result.revision !== "string") throw new Error("A API não confirmou a versão salva.");
setSyncMetadata({
endpoint: syncConfig.endpoint,
revision: result.revision,
snapshot: serializedState(candidate)
});
}

function refreshAfterCloudLoad(cloudState) {
const normalized = applyImportedCsvData(normalizeState(cloudState, DEFAULT_STATE));
applyingRemoteState = true;
try {
if (!saveState(normalized)) throw new Error("Não foi possível salvar os dados baixados neste aparelho.");
state = normalized;
renderSelects();
renderStandardLists();
renderTable();
renderBoxHistory();
renderDashboard();
} finally {
applyingRemoteState = false;
}
}

async function synchronizeData(mode = "auto", localState = state, background = false) {
if (syncInProgress) throw new Error("Já existe uma sincronização em andamento.");
if (!syncConfig) throw new Error("Configure primeiro o endereço e a chave da sincronização.");
syncInProgress = true;
if (!background) setSyncStatus("Sincronizando...", "syncing");
try {
const remote = await requestSyncApi("GET");
if (remote.state !== null && (typeof remote.state !== "object" || !Array.isArray(remote.state.registros))) {
throw new Error("Os dados recebidos do servidor não têm um formato válido.");
}

if (mode === "download") {
if (!remote.state) throw new Error("Ainda não há dados salvos no servidor.");
refreshAfterCloudLoad(remote.state);
setSyncMetadata({
endpoint: syncConfig.endpoint,
revision: remote.revision,
snapshot: serializedState(state)
});
} else if (mode === "upload") {
await writeCloudState(localState, remote.revision);
} else if (!remote.state) {
await writeCloudState(localState, null);
} else if (!syncMetadata || syncMetadata.endpoint !== syncConfig.endpoint) {
if (!isDefaultAppState(localState)) {
throw new Error("Há dados neste aparelho e no servidor. Escolha enviar este aparelho ou baixar os dados do servidor.");
}
refreshAfterCloudLoad(remote.state);
setSyncMetadata({
endpoint: syncConfig.endpoint,
revision: remote.revision,
snapshot: serializedState(state)
});
} else if (remote.revision === syncMetadata.revision) {
if (serializedState(localState) !== syncMetadata.snapshot) {
await writeCloudState(localState, remote.revision);
}
} else if (serializedState(localState) === syncMetadata.snapshot) {
refreshAfterCloudLoad(remote.state);
setSyncMetadata({
endpoint: syncConfig.endpoint,
revision: remote.revision,
snapshot: serializedState(state)
});
} else {
throw new Error("O servidor e este aparelho têm alterações diferentes. Escolha enviar este aparelho ou baixar os dados do servidor.");
}
setSyncStatus("Sincronizado", "online");
} catch (error) {
setSyncStatus("Sincronização pendente", "error");
throw error;
} finally {
syncInProgress = false;
}
}

function scheduleAutoSync(nextState) {
if (applyingRemoteState || !syncConfig || !syncMetadata ||
syncMetadata.endpoint !== syncConfig.endpoint) return;
clearTimeout(syncTimer);
const snapshot = JSON.parse(JSON.stringify(nextState));
syncTimer = setTimeout(() => {
if (syncInProgress) {
scheduleAutoSync(snapshot);
return;
}
synchronizeData("auto", snapshot).catch((error) => {
console.error("Não foi possível sincronizar os dados.", error);
showToast(`${error.message} Os dados continuam salvos neste aparelho.`);
});
}, 1200);
}

function initializeCloudflareTunnelLink() {
const status = document.getElementById("cloudflare-tunnel-status");
const link = document.getElementById("cloudflare-tunnel-link");
if (!status || !link) return;

const refreshLink = async () => {
try {
const response = await fetch("./tunnel-status", { cache: "no-store" });
if (!response.ok) throw new Error(`Não foi possível consultar o túnel (HTTP ${response.status}).`);
const result = await response.json();
if (typeof result.url !== "string") {
link.removeAttribute("href");
link.classList.add("hidden");
status.textContent = "Túnel temporário aguardando inicialização.";
return;
}
const url = new URL(result.url);
if (url.protocol !== "https:" || !url.hostname.endsWith(".trycloudflare.com")) {
throw new Error("O servidor retornou um endereço temporário inválido.");
}
link.href = url.href;
link.textContent = url.href;
link.classList.remove("hidden");
status.textContent = "Link temporário ativo. Ele muda quando o túnel reinicia.";
} catch (error) {
status.textContent = "Não foi possível consultar o link temporário.";
console.error("Falha ao consultar o túnel do Cloudflare.", error);
}
};

refreshLink();
window.setInterval(refreshLink, SYNC_POLL_INTERVAL_MS);
}

async function syncInBackground() {
if (!syncConfig || !navigator.onLine || syncInProgress) return;
try {
await synchronizeData("auto", state, true);
lastBackgroundSyncError = "";
} catch (error) {
if (lastBackgroundSyncError !== error.message) {
console.error("A sincronização automática falhou.", error);
lastBackgroundSyncError = error.message;
}
}
}

function initializeSyncControls() {
const form = document.getElementById("form-sync-settings");
const endpointInput = document.getElementById("sync-worker-url");
const accessKeyInput = document.getElementById("sync-access-key");
const syncButton = document.getElementById("btn-sync-now");
const downloadButton = document.getElementById("btn-sync-download");
const uploadButton = document.getElementById("btn-sync-upload");
if (!form || !endpointInput || !accessKeyInput) return;

if (syncConfig && isTemporaryCloudflareUrl(window.location.origin) &&
syncConfig.endpoint !== SAME_ORIGIN_SYNC_ENDPOINT &&
(syncConfig.endpoint.startsWith("http://") || isTemporaryCloudflareUrl(syncConfig.endpoint))) {
try {
saveSyncConfig(window.location.origin, syncConfig.accessKey);
} catch (error) {
console.error("Não foi possível adaptar a configuração ao link temporário.", error);
showToast(error.message);
}
}

if (syncConfig) {
endpointInput.value = syncConfig.endpoint === SAME_ORIGIN_SYNC_ENDPOINT
? window.location.origin
: syncConfig.endpoint;
accessKeyInput.value = syncConfig.accessKey;
setSyncStatus(syncMetadata ? "Sincronização configurada" : "Pronto para sincronizar");
window.setTimeout(syncInBackground, 0);
}
initializeCloudflareTunnelLink();

window.addEventListener("online", () => {
syncInBackground();
});

window.addEventListener("offline", () => {
if (syncConfig) setSyncStatus("Sem conexão — dados no aparelho", "error");
});

document.addEventListener("visibilitychange", () => {
if (document.visibilityState === "visible") syncInBackground();
});
window.setInterval(syncInBackground, SYNC_POLL_INTERVAL_MS);

form.addEventListener("submit", (event) => {
event.preventDefault();
try {
saveSyncConfig(endpointInput.value.trim(), accessKeyInput.value);
setSyncStatus("Sincronização configurada");
showToast("Configuração salva. Sincronização automática iniciada.");
syncInBackground();
} catch (error) {
showToast(error.message);
}
});

syncButton.addEventListener("click", async () => {
try {
await synchronizeData();
showToast("Dados sincronizados com sucesso.");
} catch (error) {
console.error("Falha ao sincronizar.", error);
showToast(error.message);
}
});

downloadButton.addEventListener("click", async () => {
if (!confirm("Substituir os dados deste aparelho pelos dados salvos no servidor?")) return;
try {
await synchronizeData("download");
showToast("Dados do servidor carregados neste aparelho.");
} catch (error) {
console.error("Falha ao baixar os dados.", error);
showToast(error.message);
}
});

uploadButton.addEventListener("click", async () => {
if (!confirm("Substituir todos os dados do servidor pelos dados deste aparelho? Essa ação pode apagar alterações feitas em outros aparelhos.")) return;
try {
await synchronizeData("upload");
showToast("Dados deste aparelho enviados para o servidor.");
} catch (error) {
console.error("Falha ao enviar os dados.", error);
showToast(error.message);
}
});
}

function showToast(msg) {
const toast = document.getElementById("toast");
toast.textContent = msg;
toast.classList.add("show");
clearTimeout(toast._timer);
toast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function getTodayISO() {
const now = new Date();
const offset = now.getTimezoneOffset() * 60000;
return new Date(now - offset).toISOString().split("T")[0];
}

function isValidISODate(value) {
if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
const date = new Date(`${value}T00:00:00Z`);
return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseReceiptDate(value) {
const text = String(value || "").trim();
const brMatch = text.match(/^(\d{2})\/?(\d{2})\/?(\d{4})$/);
const iso = brMatch
? `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
: text;
return isValidISODate(iso) ? iso : "";
}

function formatDateInput(value) {
const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
if (digits.length <= 2) return digits;
if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function formatDateBR(iso) {
if (!iso) return "";
const [y, m, d] = iso.split("-");
return `${d}/${m}/${y}`;
}

function formatStorageDuration(receiptDate) {
if (!receiptDate) return "Não informado";
const elapsedDays = Math.floor(
(Date.parse(`${getTodayISO()}T00:00:00Z`) - Date.parse(`${receiptDate}T00:00:00Z`)) / 86400000
);
if (elapsedDays < 0) return "Data futura";
return `${formatNumber(elapsedDays)} ${elapsedDays === 1 ? "dia" : "dias"}`;
}

function formatNumber(n) {
return Number(n || 0).toLocaleString("pt-BR");
}

function formatQuantity(n) {
return Number(n || 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

function getInventoryItem(id) {
return state.itensEstoque.find((item) => item.id === id);
}

function getProductionStockKey(tipoItem, medida) {
return JSON.stringify([
String(tipoItem || "").trim().toLocaleLowerCase("pt-BR"),
String(medida || "").trim().toLocaleLowerCase("pt-BR")
]);
}

function getProductionClientStockKey(cliente, tipoItem, medida) {
return JSON.stringify([String(cliente || "").trim().toLocaleLowerCase("pt-BR"), getProductionStockKey(tipoItem, medida)]);
}

function getDailyStockSummary() {
const latestByBox = new Map();
state.registros.forEach((record) => {
const boxId = getRecordBoxId(record);
if (!boxId) return;
const current = latestByBox.get(boxId);
if (!current ||
record.dataConferencia > current.dataConferencia ||
(record.dataConferencia === current.dataConferencia && record.id.localeCompare(current.id) > 0)) {
latestByBox.set(boxId, record);
}
});

const summary = new Map();
const addMaterial = (cliente, tipoItem, medida) => {
const key = getProductionClientStockKey(cliente, tipoItem, medida);
if (!summary.has(key)) {
summary.set(key, { cliente, tipoItem, medida, boxes: 0, saldo: 0, volumeM3: 0, volumeCalculavel: true });
}
return summary.get(key);
};

latestByBox.forEach((record) => {
const row = addMaterial(record.cliente, record.tipoItem, record.medida);
row.boxes += 1;
row.saldo += Number(record.qtdTotalContada);
const volume = calculateVolumeM3(record.medida, record.qtdTotalContada);
if (volume === null) row.volumeCalculavel = false;
else row.volumeM3 += volume;
});
state.receitasProducao.forEach((recipe) => {
recipe.componentes.forEach((component) => addMaterial(recipe.cliente, component.tipoItem, component.medida));
});

const rows = [...summary.values()].sort((a, b) =>
a.cliente.localeCompare(b.cliente, "pt-BR") ||
a.tipoItem.localeCompare(b.tipoItem, "pt-BR") ||
a.medida.localeCompare(b.medida, "pt-BR"));
return {
latestBoxes: [...latestByBox.values()],
latestDate: [...latestByBox.values()].reduce(
(latest, record) => record.dataConferencia > latest ? record.dataConferencia : latest,
""
),
rows,
balances: new Map(rows.map((row) => [
getProductionClientStockKey(row.cliente, row.tipoItem, row.medida),
row.saldo
])),
volumes: new Map(rows.map((row) => [
getProductionClientStockKey(row.cliente, row.tipoItem, row.medida),
row.volumeCalculavel ? row.volumeM3 : null
]))
};
}

// Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
btn.addEventListener("click", () => {
switchTab(btn.dataset.tab, true);
});
});

document.getElementById("btn-box-management").addEventListener("click", () => {
const name = window.prompt("Nome do novo Box:");
if (name === null) return;
const box = addCustomBox(name);
if (!box) return;
document.getElementById("select-tipo").value = `${BOX_ENTRY_VALUE_PREFIX}${box.id}`;
showToast(`${box.name} incluído e selecionado.`);
});

function switchTab(tabId, toggleCurrent = false) {
const activeTab = document.querySelector(".tab-btn.active")?.dataset.tab;
const nextTabId = toggleCurrent && activeTab === tabId ? "" : tabId;
document.querySelectorAll(".tab-btn").forEach((b) => {
const active = b.dataset.tab === nextTabId;
b.classList.toggle("active", active);
b.setAttribute("aria-selected", active ? "true" : "false");
});
document.querySelectorAll(".tab-panel").forEach((panel) => {
panel.classList.toggle("active", panel.id === nextTabId);
});
}

// Populate Selects & Lists
function renderSelects() {
const selectCliente = document.getElementById("select-cliente");
const selectTipo = document.getElementById("select-tipo");
const selectItemType = document.getElementById("select-item-type");
const selectMedida = document.getElementById("select-medida");
const filterCliente = document.getElementById("filter-cliente");
const filterTipo = document.getElementById("filter-tipo");
const loadCapacityClient = document.getElementById("client-load-capacity-client");

const curCliente = selectCliente.value;
const curTipo = selectTipo.value;
const curItemType = selectItemType.value;
const curMedida = selectMedida.value;
const curFCliente = filterCliente.value;
const curFTipo = filterTipo.value;
const curLoadCapacityClient = loadCapacityClient.value;
const conferenceTypes = [...state.tipos];
if (!conferenceTypes.some((type) => type.trim().toLocaleLowerCase("pt-BR") === "box")) {
conferenceTypes.push("Box");
}

fillSelect(selectCliente, state.clientes, "", curCliente);
renderConferenceTypeSelect(curTipo);
renderBoxNameEditSelect();
renderItemTypeSelect(curItemType);
renderMeasureSelect(curMedida);
renderProductionClientSelect();
refreshProductionComponentOptions();

fillSelect(filterCliente, state.clientes, "Todos os clientes", curFCliente);
fillSelect(filterTipo, conferenceTypes, "Todos os itens", curFTipo);
fillSelect(loadCapacityClient, state.clientes, "Selecione um cliente...", curLoadCapacityClient);
updateLoadCapacityInput();
updateVolumePreview();
}

function renderItemTypeSelect(selectedValue = document.getElementById("select-item-type").value) {
const select = document.getElementById("select-item-type");
fillSelect(select, state.tipos, "", selectedValue);

if (selectedValue && !state.tipos.includes(selectedValue)) {
const legacyGroup = document.createElement("optgroup");
legacyGroup.label = "Registro anterior";
const option = document.createElement("option");
option.value = selectedValue;
option.textContent = selectedValue === "Box" ? "Tipo anterior não informado" : selectedValue;
option.selected = true;
legacyGroup.appendChild(option);
select.appendChild(legacyGroup);
}
}

function fillAvailableMeasureSelect(select, client, itemType, selectedValue = "", preserveLegacy = false) {
const measures = getAvailableMeasures(client, itemType);
const assignedMeasure = client && itemType
? state.medidasPadraoPorClienteETipo[client]?.[itemType] || ""
: "";
const measureSelection = measures.includes(selectedValue)
? selectedValue
: measures.includes(assignedMeasure)
? assignedMeasure
: measures.length === 1
? measures[0]
: "";
fillSelect(select, measures, "", measureSelection);

if (preserveLegacy && selectedValue && !measures.includes(selectedValue)) {
const legacyGroup = document.createElement("optgroup");
legacyGroup.label = "Registro anterior";
const option = document.createElement("option");
option.value = selectedValue;
option.textContent = selectedValue;
option.selected = true;
legacyGroup.appendChild(option);
select.appendChild(legacyGroup);
}
}

function renderMeasureSelect(selectedValue = "") {
const input = document.getElementById("select-medida");
const optionsList = document.getElementById("medidas-disponiveis");
const client = document.getElementById("select-cliente").value;
const itemType = document.getElementById("select-item-type").value;
const measures = getAvailableMeasures(client, itemType);
const assignedMeasure = client && itemType
? state.medidasPadraoPorClienteETipo[client]?.[itemType] || ""
: "";
input.value = formatMeasureSpacing(selectedValue) || (
measures.includes(assignedMeasure)
? assignedMeasure
: measures.length === 1
? measures[0]
: ""
);
optionsList.innerHTML = "";
if (measures.length === 0) {
const emptyOption = document.createElement("span");
emptyOption.className = "measure-options-empty";
emptyOption.textContent = "Nenhuma medida cadastrada.";
optionsList.appendChild(emptyOption);
} else {
measures.forEach((measure) => {
const option = document.createElement("button");
option.type = "button";
option.className = "measure-option";
option.setAttribute("role", "option");
option.setAttribute("aria-selected", measure === input.value ? "true" : "false");
option.textContent = measure;
option.addEventListener("click", () => {
input.value = measure;
updateVolumePreview();
setMeasureOptionsExpanded(false);
input.focus();
});
optionsList.appendChild(option);
});
}
setMeasureOptionsExpanded(false);
}

function setMeasureOptionsExpanded(expanded) {
const input = document.getElementById("select-medida");
const toggle = document.getElementById("btn-medidas-disponiveis");
const options = document.getElementById("medidas-disponiveis");
options.classList.toggle("hidden", !expanded);
input.setAttribute("aria-expanded", expanded ? "true" : "false");
toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
}

document.getElementById("btn-medidas-disponiveis").addEventListener("click", () => {
const options = document.getElementById("medidas-disponiveis");
setMeasureOptionsExpanded(options.classList.contains("hidden"));
});

document.getElementById("select-medida").addEventListener("keydown", (event) => {
if (event.key === "Escape") {
setMeasureOptionsExpanded(false);
} else if (event.key === "ArrowDown") {
const firstOption = document.querySelector("#medidas-disponiveis .measure-option");
if (firstOption) {
event.preventDefault();
setMeasureOptionsExpanded(true);
firstOption.focus();
}
}
});

document.getElementById("medidas-disponiveis").addEventListener("keydown", (event) => {
const options = [...event.currentTarget.querySelectorAll(".measure-option")];
const currentIndex = options.indexOf(document.activeElement);
if (event.key === "Escape") {
setMeasureOptionsExpanded(false);
document.getElementById("select-medida").focus();
} else if (event.key === "ArrowDown" && currentIndex < options.length - 1) {
event.preventDefault();
options[currentIndex + 1].focus();
} else if (event.key === "ArrowUp" && currentIndex > 0) {
event.preventDefault();
options[currentIndex - 1].focus();
}
});

document.addEventListener("click", (event) => {
const wrapper = document.getElementById("measure-select-wrapper");
if (!wrapper.contains(event.target)) setMeasureOptionsExpanded(false);
});

document.getElementById("select-item-type").addEventListener("change", (event) => {
renderMeasureSelect("");
updateVolumePreview();
});

document.getElementById("select-cliente").addEventListener("change", () => {
renderMeasureSelect("");
updateVolumePreview();
});

function renderConferenceTypeSelect(selectedValue = document.getElementById("select-tipo").value) {
const select = document.getElementById("select-tipo");
select.innerHTML = '<option value=""></option>';
state.boxes.forEach((box) => {
const option = document.createElement("option");
option.value = `${BOX_ENTRY_VALUE_PREFIX}${box.id}`;
option.textContent = box.name;
option.selected = option.value === selectedValue;
select.appendChild(option);
});

if (selectedValue.startsWith(LEGACY_TYPE_VALUE_PREFIX) || selectedValue.startsWith(BOX_MODEL_VALUE_PREFIX)) {
const legacyGroup = document.createElement("optgroup");
legacyGroup.label = "Registro anterior";
const option = document.createElement("option");
option.value = selectedValue;
option.textContent = selectedValue.startsWith(BOX_MODEL_VALUE_PREFIX)
? state.modelosBox.find((model) => model.id === selectedValue.slice(BOX_MODEL_VALUE_PREFIX.length))?.nome || "Box de modelo anterior"
: selectedValue.slice(LEGACY_TYPE_VALUE_PREFIX.length);
option.selected = true;
legacyGroup.appendChild(option);
select.appendChild(legacyGroup);
}
}

function renderBoxNameEditSelect(selectedId = document.getElementById("select-edit-box").value) {
const select = document.getElementById("select-edit-box");
select.innerHTML = '<option value=""></option>';
state.boxes.forEach((box) => {
const option = document.createElement("option");
option.value = box.id;
option.textContent = box.name;
option.selected = box.id === selectedId;
select.appendChild(option);
});

const selectedBox = state.boxes.find((box) => box.id === selectedId);
const nameInput = document.getElementById("input-edit-box-name");
nameInput.value = selectedBox ? selectedBox.name : "";
nameInput.disabled = !selectedBox;
document.getElementById("btn-rename-box").disabled = !selectedBox;
}

function getSelectedBox(selectedValue) {
if (!selectedValue.startsWith(BOX_ENTRY_VALUE_PREFIX)) return null;
const boxId = selectedValue.slice(BOX_ENTRY_VALUE_PREFIX.length);
return state.boxes.find((box) => box.id === boxId) || null;
}

function getRecordBoxId(record) {
return record.boxId || (record.boxNumber ? `number-${record.boxNumber}` : "");
}

function getRecordBox(record) {
const boxId = getRecordBoxId(record);
return boxId ? state.boxes.find((box) => box.id === boxId) || null : null;
}

function getRecordBoxName(record) {
const box = getRecordBox(record);
return box ? box.name : "";
}

function getConferenceBoxModelId(selectedValue) {
return selectedValue.startsWith(BOX_MODEL_VALUE_PREFIX)
? selectedValue.slice(BOX_MODEL_VALUE_PREFIX.length)
: "";
}

function getItemTypeLabel(record) {
if (record.modeloBoxId) {
return state.modelosBox.find((model) => model.id === record.modeloBoxId)?.nome || record.tipoItem;
}
return getRecordBoxId(record) && record.tipoItem === "Box" ? "Tipo não informado" : record.tipoItem;
}

function getConferenceTypeLabel(record) {
const itemType = getItemTypeLabel(record);
const boxName = getRecordBoxName(record);
return boxName ? `${boxName} — ${itemType}` : itemType;
}

function calculateVolumeM3(measure, quantity) {
const dimensions = String(measure || "").match(/\d+(?:[.,]\d+)?/g) || [];
if (dimensions.length !== 3) return null;

const volumePerPiece = dimensions
.map((dimension) => Number(dimension.replace(",", ".")))
.reduce((volume, dimension) => volume * dimension, 1);
const total = Number(quantity);
if (!Number.isFinite(volumePerPiece) || volumePerPiece <= 0 || !Number.isFinite(total) || total < 0) return null;
return volumePerPiece * total;
}

function formatVolumeValue(volume) {
return volume.toLocaleString("pt-BR", { maximumFractionDigits: 12 });
}

function formatVolumeM3(measure, quantity) {
const volume = calculateVolumeM3(measure, quantity);
return volume === null ? "—" : formatVolumeValue(volume);
}

function updateVolumePreview() {
const measure = document.getElementById("select-medida").value;
const quantity = document.getElementById("input-total").value;
const volume = quantity === "" ? null : calculateVolumeM3(measure, quantity);
document.getElementById("input-volume-m3").value = volume === null ? "" : formatVolumeValue(volume);
}

const measureInput = document.getElementById("select-medida");
measureInput.addEventListener("input", updateVolumePreview);
measureInput.addEventListener("change", updateVolumePreview);
measureInput.addEventListener("blur", () => {
const formattedMeasure = formatMeasureSpacing(measureInput.value.trim());
if (measureInput.value !== formattedMeasure) {
measureInput.value = formattedMeasure;
updateVolumePreview();
}
});

const inputReceiptDate = document.getElementById("input-data-recebimento");
const receiptDatePicker = document.getElementById("input-data-recebimento-picker");
const inputConferenceDate = document.getElementById("input-data");
const conferenceDatePicker = document.getElementById("input-data-picker");

function bindDateEntry(input, picker, button) {
input.addEventListener("input", () => {
input.value = formatDateInput(input.value);
picker.value = parseReceiptDate(input.value);
});

input.addEventListener("blur", () => {
const date = parseReceiptDate(input.value);
if (date) input.value = formatDateBR(date);
});

picker.addEventListener("change", () => {
input.value = picker.value ? formatDateBR(picker.value) : "";
});

button.addEventListener("click", () => {
if (typeof picker.showPicker === "function") picker.showPicker();
else {
picker.focus();
picker.click();
}
});
}

bindDateEntry(
inputReceiptDate,
receiptDatePicker,
document.getElementById("btn-data-recebimento-picker")
);
bindDateEntry(
inputConferenceDate,
conferenceDatePicker,
document.getElementById("btn-data-picker")
);

function fillSelect(selectEl, items, placeholder, selectedValue) {
selectEl.innerHTML = `<option value="">${placeholder}</option>`;
items.forEach((item) => {
const opt = document.createElement("option");
opt.value = item;
opt.textContent = item;
if (item === selectedValue) opt.selected = true;
selectEl.appendChild(opt);
});
}

function renderClientMeasures() {
const clientSelect = document.getElementById("select-measure-client");
const typeSelect = document.getElementById("select-client-measure-type");
const measureSelect = document.getElementById("select-client-measure");
const list = document.getElementById("list-client-measures");
const status = document.getElementById("client-measure-status");
const client = clientSelect.value;
const itemType = typeSelect.value;
const selectedMeasures = state.medidasPorClienteETipo[client]?.[itemType] || [];

fillSelect(clientSelect, state.clientes, "Selecione um cliente...", client);
fillSelect(typeSelect, state.tipos, "Selecione um tipo de item...", itemType);
fillSelect(measureSelect, state.medidas, "Selecione uma medida...", measureSelect.value);
measureSelect.disabled = !client || !itemType || state.medidas.length === 0;
list.innerHTML = "";

if (!client || !itemType) {
status.textContent = "Selecione o cliente, o tipo de item e a medida.";
} else {
const assignedMeasure = state.medidasPadraoPorClienteETipo[client]?.[itemType] || "";
status.textContent = selectedMeasures.length
? `Medidas atribuídas: ${selectedMeasures.join(", ")}. Padrão: ${assignedMeasure}.`
: "Esta combinação ainda não possui medida atribuída.";
}

let combinationsCount = 0;
Object.keys(state.medidasPorClienteETipo).forEach((clientName) => {
Object.keys(state.medidasPorClienteETipo[clientName]).forEach((typeName) => {
state.medidasPorClienteETipo[clientName][typeName].forEach((measure) => {
combinationsCount++;
const li = document.createElement("li");
const label = document.createElement("span");
label.textContent = `${clientName} · ${typeName} · ${measure}`;
const actions = document.createElement("div");
actions.className = "list-actions";
const editButton = document.createElement("button");
editButton.type = "button";
editButton.className = "btn-del-item";
editButton.textContent = "Editar";
editButton.addEventListener("click", () => editClientMeasure(clientName, typeName, measure));
const button = document.createElement("button");
button.type = "button";
button.className = "btn-del-item";
button.textContent = "Remover";
button.addEventListener("click", () => removeClientMeasure(clientName, typeName, measure));
actions.append(editButton, button);
li.append(label, actions);
list.appendChild(li);
});
});
});
if (combinationsCount === 0) {
list.innerHTML = '<li class="list-empty">Nenhuma combinação cadastrada.</li>';
}
}

document.getElementById("select-client-measure-type").addEventListener("change", renderClientMeasures);

function editClientMeasure(client, itemType, measure) {
const clientSelect = document.getElementById("select-measure-client");
const typeSelect = document.getElementById("select-client-measure-type");
const measureSelect = document.getElementById("select-client-measure");
editingClientMeasure = { client, itemType, measure };
fillSelect(clientSelect, state.clientes, "Selecione um cliente...", client);
fillSelect(typeSelect, state.tipos, "Selecione um tipo de item...", itemType);
fillSelect(measureSelect, state.medidas, "Selecione uma medida...", measure);
clientSelect.value = client;
typeSelect.value = itemType;
measureSelect.disabled = false;
renderClientMeasures();
document.getElementById("form-client-measures").scrollIntoView({ behavior: "smooth", block: "center" });
showToast("Ajuste os campos e toque em Atribuir medida.");
}

function removeClientMeasure(client, itemType, measure) {
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
const remainingMeasures = (nextMeasuresByClientAndType[client]?.[itemType] || [])
.filter((item) => item !== measure);
if (remainingMeasures.length) {
nextMeasuresByClientAndType[client][itemType] = remainingMeasures;
} else {
delete nextMeasuresByClientAndType[client][itemType];
if (Object.keys(nextMeasuresByClientAndType[client]).length === 0) {
delete nextMeasuresByClientAndType[client];
}
}

const nextDefaults = cloneClientTypeDefaults(state.medidasPadraoPorClienteETipo);
if (nextDefaults[client]?.[itemType] === measure) {
if (remainingMeasures.length) {
nextDefaults[client][itemType] = remainingMeasures[0];
} else {
delete nextDefaults[client][itemType];
if (Object.keys(nextDefaults[client]).length === 0) delete nextDefaults[client];
}
}

const nextState = {
...state,
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorCliente: getMeasuresByClient(nextMeasuresByClientAndType)
};
if (!saveState(nextState)) return;
state = nextState;
renderClientMeasures();
renderMeasureSelect(document.getElementById("select-medida").value);
showToast(`Medida ${measure} removida de ${client} — ${itemType}.`);
}

document.getElementById("select-measure-client").addEventListener("change", renderClientMeasures);
document.getElementById("form-client-measures").addEventListener("submit", (event) => {
event.preventDefault();
const client = document.getElementById("select-measure-client").value;
const itemType = document.getElementById("select-client-measure-type").value;
const measure = document.getElementById("select-client-measure").value;
if (!client || !itemType || !measure) {
showToast("Selecione o cliente, o tipo de item e a medida.");
return;
}
if (!state.clientes.includes(client) || !state.tipos.includes(itemType) || !state.medidas.includes(measure)) {
showToast("Uma das opções selecionadas não está cadastrada.");
return;
}
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
const nextDefaults = cloneClientTypeDefaults(state.medidasPadraoPorClienteETipo);
if (editingClientMeasure) {
const previous = editingClientMeasure;
const previousMeasures = (nextMeasuresByClientAndType[previous.client]?.[previous.itemType] || [])
.filter((item) => item !== previous.measure);
if (previousMeasures.length) {
nextMeasuresByClientAndType[previous.client][previous.itemType] = previousMeasures;
} else {
delete nextMeasuresByClientAndType[previous.client][previous.itemType];
if (Object.keys(nextMeasuresByClientAndType[previous.client]).length === 0) {
delete nextMeasuresByClientAndType[previous.client];
}
}
if (nextDefaults[previous.client]?.[previous.itemType] === previous.measure) {
if (previousMeasures.length) {
nextDefaults[previous.client][previous.itemType] = previousMeasures[0];
} else {
delete nextDefaults[previous.client][previous.itemType];
if (Object.keys(nextDefaults[previous.client]).length === 0) delete nextDefaults[previous.client];
}
}
}
const clientTypes = nextMeasuresByClientAndType[client] || Object.create(null);
clientTypes[itemType] = [...new Set([...(clientTypes[itemType] || []), measure])];
nextMeasuresByClientAndType[client] = clientTypes;
nextDefaults[client] = Object.assign(Object.create(null), nextDefaults[client] || {});
nextDefaults[client][itemType] = measure;
const nextMeasuresByType = Object.assign(Object.create(null), state.medidasPorTipo);
nextMeasuresByType[itemType] = [...new Set([...(nextMeasuresByType[itemType] || []), measure])];
const nextState = {
...state,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPorTipo: nextMeasuresByType,
medidasPorCliente: getMeasuresByClient(nextMeasuresByClientAndType)
};
if (!saveState(nextState)) return;
state = nextState;
editingClientMeasure = null;
renderClientMeasures();
if (document.getElementById("select-cliente").value === client &&
document.getElementById("select-item-type").value === itemType) {
renderMeasureSelect(measure);
updateVolumePreview();
}
showToast(`Medida atribuída a ${client} — ${itemType}.`);
});

document.getElementById("form-add-measure").addEventListener("submit", (event) => {
event.preventDefault();
const input = document.getElementById("input-new-measure");
const measure = formatMeasureSpacing(input.value.trim());
if (!measure) return;
if (state.medidas.some((item) => item.toLocaleLowerCase("pt-BR") === measure.toLocaleLowerCase("pt-BR"))) {
showToast("Esta medida já está cadastrada.");
return;
}
const nextState = {
...state,
medidas: [...state.medidas, measure],
medidasPorTipo: addMeasureToTypes(state.medidasPorTipo, measure)
};
if (!saveState(nextState)) return;
state = nextState;
input.value = "";
renderStandardLists();
renderClientMeasures();
renderMeasureSelect(measure);
showToast(`Medida "${measure}" cadastrada.`);
});

function renderStandardLists() {
renderList("clientes", "list-clientes");
renderList("tipos", "list-tipos");
renderList("medidas", "list-medidas");
renderClientMeasures();
refreshProductionComponentOptions();
renderProductionRecipes();
}

document.getElementById("select-edit-box").addEventListener("change", (event) => {
renderBoxNameEditSelect(event.currentTarget.value);
});

function addCustomBox(name) {
const cleanName = name.trim();
if (!cleanName) {
showToast("Informe um nome para o Box.");
return null;
}
if (state.boxes.some((box) => box.name.trim().toLocaleLowerCase("pt-BR") === cleanName.toLocaleLowerCase("pt-BR"))) {
showToast("Já existe um Box com esse nome.");
return null;
}

const box = { id: createEntryId("custom-box"), name: cleanName, number: null };
const boxes = [...state.boxes, box];
if (!saveState({ ...state, boxes })) return null;
state = { ...state, boxes };
renderSelects();
renderBoxHistory();
renderTable();
return box;
}

document.getElementById("form-add-box").addEventListener("submit", (event) => {
event.preventDefault();
const box = addCustomBox(document.getElementById("input-new-box-name").value);
if (!box) return;
document.getElementById("input-new-box-name").value = "";
showToast(`${box.name} incluído com sucesso.`);
});

document.getElementById("form-rename-box").addEventListener("submit", (event) => {
event.preventDefault();
const boxId = document.getElementById("select-edit-box").value;
const name = document.getElementById("input-edit-box-name").value.trim();
const box = state.boxes.find((item) => item.id === boxId);
if (!box) return;
if (!name) {
showToast("Informe o novo nome do Box.");
return;
}
if (state.boxes.some((item) =>
item.id !== boxId &&
item.name.trim().toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR")
)) {
showToast("Já existe um Box com esse nome.");
return;
}

const boxes = state.boxes.map((item) => item.id === boxId ? { ...item, name } : item);
if (!saveState({ ...state, boxes })) return;
state = { ...state, boxes };
renderSelects();
renderBoxHistory();
renderTable();
showToast(`${name} atualizado com sucesso.`);
});

function renderList(key, ulId) {
const ul = document.getElementById(ulId);
ul.innerHTML = "";
if (state[key].length === 0) {
ul.innerHTML = `<li style="color:#6b7280;font-size:0.84rem;">Nenhum item cadastrado.</li>`;
return;
}
state[key].forEach((item, index) => {
const li = document.createElement("li");
const span = document.createElement("span");
span.textContent = item;

const actions = document.createElement("div");
actions.className = "list-actions";
const editButton = document.createElement("button");
editButton.type = "button";
editButton.className = "btn-del-item";
editButton.textContent = "Editar";
editButton.addEventListener("click", () => editStandardItem(key, index));

const btn = document.createElement("button");
btn.type = "button";
btn.className = "btn-del-item";
btn.textContent = "Excluir";
btn.addEventListener("click", () => {
if (key === "medidas") {
const measure = state.medidas[index];
if (window.confirm(`Excluir a medida "${measure}" dos cadastros?`)) {
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
const nextDefaults = cloneClientTypeDefaults(state.medidasPadraoPorClienteETipo);
Object.keys(nextMeasuresByClientAndType).forEach((client) => {
Object.keys(nextMeasuresByClientAndType[client]).forEach((itemType) => {
const remaining = nextMeasuresByClientAndType[client][itemType].filter((item) => item !== measure);
if (remaining.length) nextMeasuresByClientAndType[client][itemType] = remaining;
else delete nextMeasuresByClientAndType[client][itemType];
if (nextDefaults[client]?.[itemType] === measure) {
if (remaining.length) nextDefaults[client][itemType] = remaining[0];
else delete nextDefaults[client][itemType];
}
});
if (Object.keys(nextMeasuresByClientAndType[client]).length === 0) delete nextMeasuresByClientAndType[client];
if (nextDefaults[client] && Object.keys(nextDefaults[client]).length === 0) delete nextDefaults[client];
});
const nextMeasuresByType = Object.assign(Object.create(null), state.medidasPorTipo);
Object.keys(nextMeasuresByType).forEach((itemType) => {
nextMeasuresByType[itemType] = nextMeasuresByType[itemType].filter((item) => item !== measure);
});
state.medidas.splice(index, 1);
const nextState = {
...state,
medidasPorCliente: getMeasuresByClient(nextMeasuresByClientAndType),
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorTipo: nextMeasuresByType
};
if (!saveState(nextState)) return;
state = nextState;
}
} else if (key === "clientes") {
if (!window.confirm(`Excluir o cliente "${item}" dos cadastros?`)) return;
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
const nextDefaults = cloneClientTypeDefaults(state.medidasPadraoPorClienteETipo);
const nextMeasuresByClient = Object.assign(Object.create(null), state.medidasPorCliente);
delete nextMeasuresByClientAndType[item];
delete nextDefaults[item];
delete nextMeasuresByClient[item];
const nextState = {
...state,
clientes: state.clientes.filter((client) => client !== item),
capacidadesCarga: state.capacidadesCarga.filter((capacity) => capacity.cliente !== item),
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorCliente: nextMeasuresByClient
};
if (!saveState(nextState)) return;
state = nextState;
} else if (key === "tipos") {
const nextMeasuresByType = Object.assign(Object.create(null), state.medidasPorTipo);
delete nextMeasuresByType[item];
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
const nextDefaults = cloneClientTypeDefaults(state.medidasPadraoPorClienteETipo);
Object.keys(nextMeasuresByClientAndType).forEach((client) => {
delete nextMeasuresByClientAndType[client][item];
if (Object.keys(nextMeasuresByClientAndType[client]).length === 0) delete nextMeasuresByClientAndType[client];
});
Object.keys(nextDefaults).forEach((client) => {
delete nextDefaults[client][item];
if (Object.keys(nextDefaults[client]).length === 0) delete nextDefaults[client];
});
const nextState = {
...state,
tipos: state.tipos.filter((itemType) => itemType !== item),
medidasPorTipo: nextMeasuresByType,
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorCliente: getMeasuresByClient(nextMeasuresByClientAndType)
};
if (!saveState(nextState)) return;
state = nextState;
} else {
state[key].splice(index, 1);
saveState();
}
renderSelects();
renderStandardLists();
showToast("Item removido dos cadastros.");
});

actions.append(editButton, btn);
li.appendChild(span);
li.appendChild(actions);
ul.appendChild(li);
});
}

function editStandardItem(key, index) {
const current = state[key][index];
const value = window.prompt(
key === "clientes" ? "Novo nome do cliente:" :
key === "tipos" ? "Novo nome do tipo de item:" :
"Nova medida:",
current
);
if (!value || !value.trim()) return;
const nextValue = key === "clientes"
? formatClientName(value)
: key === "medidas"
? formatMeasureSpacing(value.trim())
: value.trim();
if (state[key].some((item, itemIndex) =>
itemIndex !== index &&
item.toLocaleLowerCase("pt-BR") === nextValue.toLocaleLowerCase("pt-BR")
)) {
showToast("Este nome já está cadastrado.");
return;
}

if (key === "clientes") {
const nextDefaults = Object.assign(Object.create(null), state.medidasPadraoPorClienteETipo);
if (nextDefaults[current]) {
nextDefaults[nextValue] = nextDefaults[current];
delete nextDefaults[current];
}
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
if (nextMeasuresByClientAndType[current]) {
nextMeasuresByClientAndType[nextValue] = nextMeasuresByClientAndType[current];
delete nextMeasuresByClientAndType[current];
}
const nextByClient = Object.assign(Object.create(null), state.medidasPorCliente);
if (nextByClient[current]) {
nextByClient[nextValue] = nextByClient[current];
delete nextByClient[current];
}
const nextState = {
...state,
clientes: state.clientes.map((item, itemIndex) => itemIndex === index ? nextValue : item),
capacidadesCarga: state.capacidadesCarga.map((capacity) =>
capacity.cliente === current ? { ...capacity, cliente: nextValue } : capacity
),
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPorCliente: nextByClient,
receitasProducao: state.receitasProducao.map((recipe) =>
recipe.cliente === current ? { ...recipe, cliente: nextValue } : recipe
),
registros: state.registros.map((record) => record.cliente === current ? { ...record, cliente: nextValue } : record)
};
if (!saveState(nextState)) return;
state = nextState;
} else if (key === "tipos") {
const nextMeasuresByType = Object.assign(Object.create(null), state.medidasPorTipo);
if (nextMeasuresByType[current]) {
nextMeasuresByType[nextValue] = nextMeasuresByType[current];
delete nextMeasuresByType[current];
}
const nextDefaults = Object.assign(Object.create(null), state.medidasPadraoPorClienteETipo);
Object.keys(nextDefaults).forEach((client) => {
if (Object.prototype.hasOwnProperty.call(nextDefaults[client], current)) {
nextDefaults[client][nextValue] = nextDefaults[client][current];
delete nextDefaults[client][current];
}
});
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
Object.keys(nextMeasuresByClientAndType).forEach((client) => {
if (Object.prototype.hasOwnProperty.call(nextMeasuresByClientAndType[client], current)) {
nextMeasuresByClientAndType[client][nextValue] = nextMeasuresByClientAndType[client][current];
delete nextMeasuresByClientAndType[client][current];
}
});
const nextState = {
...state,
tipos: state.tipos.map((item, itemIndex) => itemIndex === index ? nextValue : item),
medidasPorTipo: nextMeasuresByType,
medidasPadraoPorClienteETipo: nextDefaults,
medidasPorClienteETipo: nextMeasuresByClientAndType,
itensEstoque: state.itensEstoque.map((item) =>
item.nome === current ? { ...item, nome: nextValue } : item
),
receitasProducao: state.receitasProducao.map((recipe) => ({
...recipe,
componentes: recipe.componentes.map((component) =>
component.tipoItem === current ? { ...component, tipoItem: nextValue } : component
)
})),
registros: state.registros.map((record) => record.tipoItem === current ? { ...record, tipoItem: nextValue } : record)
};
if (!saveState(nextState)) return;
state = nextState;
} else if (key === "medidas") {
const replaceMeasure = (measure) => measure === current ? nextValue : measure;
const nextByClient = Object.assign(Object.create(null), state.medidasPorCliente);
Object.keys(nextByClient).forEach((client) => {
nextByClient[client] = [...new Set(nextByClient[client].map(replaceMeasure))];
});
const nextMeasuresByType = Object.assign(Object.create(null), state.medidasPorTipo);
Object.keys(nextMeasuresByType).forEach((itemType) => {
nextMeasuresByType[itemType] = [...new Set(nextMeasuresByType[itemType].map(replaceMeasure))];
});
const nextDefaults = Object.assign(Object.create(null), state.medidasPadraoPorClienteETipo);
Object.keys(nextDefaults).forEach((client) => {
Object.keys(nextDefaults[client]).forEach((itemType) => {
if (nextDefaults[client][itemType] === current) nextDefaults[client][itemType] = nextValue;
});
});
const nextMeasuresByClientAndType = cloneMeasuresByClientAndType(state.medidasPorClienteETipo);
Object.keys(nextMeasuresByClientAndType).forEach((client) => {
Object.keys(nextMeasuresByClientAndType[client]).forEach((itemType) => {
nextMeasuresByClientAndType[client][itemType] = [
...new Set(nextMeasuresByClientAndType[client][itemType].map(replaceMeasure))
];
});
});
const nextState = {
...state,
medidas: state.medidas.map((item, itemIndex) => itemIndex === index ? nextValue : item),
medidasPorCliente: nextByClient,
medidasPorClienteETipo: nextMeasuresByClientAndType,
medidasPorTipo: nextMeasuresByType,
medidasPadraoPorClienteETipo: nextDefaults,
itensEstoque: state.itensEstoque.map((item) =>
item.medida === current ? { ...item, medida: nextValue } : item
),
receitasProducao: state.receitasProducao.map((recipe) => ({
...recipe,
componentes: recipe.componentes.map((component) =>
component.medida === current ? { ...component, medida: nextValue } : component
)
})),
registros: state.registros.map((record) => record.medida === current ? { ...record, medida: nextValue } : record)
};
if (!saveState(nextState)) return;
state = nextState;
}

renderSelects();
renderStandardLists();
renderTable();
renderBoxHistory();
renderDashboard();
showToast("Cadastro atualizado.");
}

// Add Standard Forms
document.querySelectorAll(".add-standard-form").forEach((form) => {
form.addEventListener("submit", (e) => {
e.preventDefault();
if (form.id === "form-add-measure") return;
const listKey = form.dataset.list;
const input = form.querySelector("input");
const val = listKey === "clientes" ? formatClientName(input.value) : input.value.trim();
if (!val) return;

if (!state[listKey].some((x) => x.toLowerCase() === val.toLowerCase())) {
state[listKey].push(val);
if (listKey === "tipos" && !state.medidasPorTipo[val]) {
state.medidasPorTipo[val] = [];
}
saveState();
renderSelects();
renderStandardLists();
showToast(`"${val}" adicionado aos cadastros!`);
} else {
showToast("Este item já está cadastrado.");
}
input.value = "";
});
});

// Quick "+" button next to selects
document.querySelectorAll(".btn-quick-add").forEach((btn) => {
btn.addEventListener("click", () => {
const target = btn.dataset.target;
if (target === "medidas") {
const novo = prompt("Nova Medida (ex: 1,10 x 0,07 x 0,019):");
if (!novo || !novo.trim()) return;
const clean = formatMeasureSpacing(novo.trim());
if (state.medidas.some((measure) => measure.toLocaleLowerCase("pt-BR") === clean.toLocaleLowerCase("pt-BR"))) {
showToast("Esta medida já está cadastrada.");
return;
}
const nextState = {
...state,
medidas: [...state.medidas, clean],
medidasPorTipo: addMeasureToTypes(state.medidasPorTipo, clean)
};
if (!saveState(nextState)) return;
state = nextState;
renderClientMeasures();
renderStandardLists();
renderMeasureSelect(clean);
updateVolumePreview();
showToast(`"${clean}" selecionada.`);
return;
}

const labels = {
clientes: "Novo Cliente:",
tipos: "Novo Tipo de Item (Madeira):"
};
const selectIds = {
clientes: "select-cliente",
tipos: "select-item-type"
};
const novo = prompt(labels[target]);
if (!novo || !novo.trim()) return;
const clean = target === "clientes" ? formatClientName(novo) : novo.trim();
if (!state[target].some((x) => x.toLowerCase() === clean.toLowerCase())) {
state[target].push(clean);
if (target === "tipos" && !state.medidasPorTipo[clean]) {
state.medidasPorTipo[clean] = [];
}
saveState();
renderSelects();
renderStandardLists();
}
document.getElementById(selectIds[target]).value = clean;
renderMeasureSelect(document.getElementById("select-medida").value);
updateVolumePreview();
showToast(`"${clean}" selecionado!`);
});
});

// Auto-calculate total units
const inputPacotes = document.getElementById("input-pacotes");
const inputUnidPacote = document.getElementById("input-unid-pacote");
const inputLinhasPacote = document.getElementById("input-linhas-pacote");
const inputColunasPacote = document.getElementById("input-colunas-pacote");
const inputTotal = document.getElementById("input-total");
const autoTotalButton = document.getElementById("btn-total-auto");
const manualTotalButton = document.getElementById("btn-total-manual");

function updateAutoTotal() {
if (manualTotalOverride) return;
const p = Number(inputPacotes.value) || 0;
const u = Number(inputUnidPacote.value) || 0;
inputTotal.value = p * u > 0 ? p * u : "";
updateTotalModeControls();
updateVolumePreview();
}

function updateTotalModeControls() {
autoTotalButton.classList.toggle("active", !manualTotalOverride);
autoTotalButton.setAttribute("aria-pressed", manualTotalOverride ? "false" : "true");
manualTotalButton.classList.toggle("active", manualTotalOverride);
manualTotalButton.setAttribute("aria-pressed", manualTotalOverride ? "true" : "false");
}

autoTotalButton.addEventListener("click", () => {
manualTotalOverride = false;
updateAutoTotal();
});

manualTotalButton.addEventListener("click", () => {
manualTotalOverride = true;
updateTotalModeControls();
});

inputPacotes.addEventListener("input", updateAutoTotal);
inputUnidPacote.addEventListener("input", updateAutoTotal);

function updatePackageGrid() {
const hasLines = inputLinhasPacote.value !== "";
const hasColumns = inputColunasPacote.value !== "";
inputUnidPacote.readOnly = hasLines && hasColumns;

if (hasLines && hasColumns) {
const lines = Number(inputLinhasPacote.value);
const columns = Number(inputColunasPacote.value);
const units = lines * columns;
inputUnidPacote.value = Number.isSafeInteger(lines) && Number.isSafeInteger(columns) &&
lines > 0 && columns > 0 && Number.isSafeInteger(units) ? String(units) : "";
}
updateAutoTotal();
}

inputLinhasPacote.addEventListener("input", updatePackageGrid);
inputColunasPacote.addEventListener("input", updatePackageGrid);

inputTotal.addEventListener("input", () => {
manualTotalOverride = true;
updateTotalModeControls();
updateVolumePreview();
});

// Save or Update Conferência
const formConferencia = document.getElementById("form-conferencia");
formConferencia.addEventListener("submit", (e) => {
e.preventDefault();

const editId = document.getElementById("edit-id").value;
const selectedType = document.getElementById("select-tipo").value;
const selectedItemType = document.getElementById("select-item-type").value;
const measure = formatMeasureSpacing(document.getElementById("select-medida").value.trim());
const selectedBox = getSelectedBox(selectedType);
const boxModelId = getConferenceBoxModelId(selectedType);
const boxModel = boxModelId
? state.modelosBox.find((model) => model.id === boxModelId)
: null;
if (boxModelId && !boxModel) {
showToast("O modelo de box selecionado não está mais cadastrado.");
return;
}
if (!measure) {
showToast("Digite ou selecione uma medida.");
return;
}
const totalQuantity = Number(inputTotal.value);
const hasLines = inputLinhasPacote.value !== "";
const hasColumns = inputColunasPacote.value !== "";
if (hasLines !== hasColumns) {
showToast("Preencha linhas e colunas por pacote ou deixe os dois campos em branco.");
return;
}
const packageLines = hasLines ? Number(inputLinhasPacote.value) : null;
const packageColumns = hasColumns ? Number(inputColunasPacote.value) : null;
if (hasLines && (
!Number.isSafeInteger(packageLines) ||
!Number.isSafeInteger(packageColumns) ||
packageLines < 1 ||
packageColumns < 1 ||
packageLines * packageColumns !== Number(inputUnidPacote.value)
)) {
showToast("Linhas × colunas deve corresponder às unidades por pacote.");
return;
}
if (selectedBox && (!Number.isInteger(totalQuantity) || totalQuantity < 1)) {
showToast("Informe uma quantidade total válida para o Box.");
return;
}
const receiptDate = parseReceiptDate(inputReceiptDate.value);
if (!isValidISODate(receiptDate) || receiptDate > getTodayISO()) {
showToast("Informe uma data de chegada válida no formato DD/MM/AAAA, que não seja futura.");
return;
}
const conferenceDate = parseReceiptDate(inputConferenceDate.value);
if (!isValidISODate(conferenceDate)) {
showToast("Informe uma data de conferência válida no formato DD/MM/AAAA.");
return;
}
const record = {
id: editId || (selectedBox ? createEntryId("box-record") : String(Date.now())),
cliente: document.getElementById("select-cliente").value,
tipoItem: selectedItemType,
medida: measure,
qtdPacotes: Number(inputPacotes.value) || 0,
qtdPorPacote: Number(inputUnidPacote.value) || 0,
...(hasLines ? {
qtdLinhasPorPacote: packageLines,
qtdColunasPorPacote: packageColumns
} : {}),
qtdTotalContada: totalQuantity || 0,
qtdTotalManual: manualTotalOverride,
dataRecebimento: receiptDate,
dataConferencia: conferenceDate,
conferente: document.getElementById("input-conferente").value.trim(),
...(selectedBox ? {
boxId: selectedBox.id,
...(Number.isInteger(selectedBox.number) ? { boxNumber: selectedBox.number } : {})
} : {}),
...(boxModel ? { modeloBoxId: boxModel.id } : {})
};

if (editId) {
const idx = state.registros.findIndex((r) => r.id === editId);
if (idx !== -1) state.registros[idx] = record;
showToast(selectedBox ? `${selectedBox.name} atualizado!` : "Conferência atualizada!");
} else {
state.registros.unshift(record);
showToast(selectedBox ? `${selectedBox.name} salvo com sucesso!` : "Conferência salva com sucesso!");
}

saveState();
resetForm();
renderTable();
renderBoxHistory();
renderDashboard();
});

function resetForm() {
document.getElementById("edit-id").value = "";
document.getElementById("form-title").textContent = "Registrar Box";
document.getElementById("btn-submit").textContent = "Salvar Box";
document.getElementById("btn-cancel-edit").classList.add("hidden");

document.getElementById("select-tipo").value = "";
renderConferenceTypeSelect("");
document.getElementById("select-item-type").value = "";
renderItemTypeSelect("");
document.getElementById("select-cliente").value = "";
renderMeasureSelect("");
inputPacotes.value = "";
inputUnidPacote.value = "";
inputLinhasPacote.value = "";
inputColunasPacote.value = "";
inputUnidPacote.readOnly = false;
inputTotal.value = "";
updateVolumePreview();
manualTotalOverride = false;
updateTotalModeControls();
inputConferenceDate.value = formatDateBR(getTodayISO());
conferenceDatePicker.value = getTodayISO();
document.getElementById("input-conferente").value = "";
inputReceiptDate.value = "";
receiptDatePicker.value = "";
receiptDatePicker.max = getTodayISO();
}

function renderBoxHistory() {
const tbody = document.getElementById("tbody-conferencias-box");
const records = state.registros
.filter((record) => getRecordBoxId(record))
.sort((a, b) => b.dataConferencia.localeCompare(a.dataConferencia) || b.id.localeCompare(a.id));

tbody.innerHTML = records.map((record) => `
<tr>
<td><strong>${escapeHTML(getRecordBoxName(record))}</strong></td>
<td>${escapeHTML(getItemTypeLabel(record))}</td>
<td>${record.dataRecebimento ? formatDateBR(record.dataRecebimento) : "Não informado"}</td>
<td>${formatStorageDuration(record.dataRecebimento)}</td>
<td>${formatDateBR(record.dataConferencia)}</td>
<td>${escapeHTML(record.conferente || "—")}</td>
<td>${escapeHTML(record.cliente)}</td>
<td>${escapeHTML(record.medida)}</td>
<td class="num">${record.qtdPacotes === 0 && record.qtdPorPacote === 0 ? "—" : formatNumber(record.qtdPacotes)}</td>
<td class="num">${record.qtdPacotes === 0 && record.qtdPorPacote === 0 ? "—" : formatNumber(record.qtdPorPacote)}</td>
<td class="num">${record.qtdLinhasPorPacote ? formatNumber(record.qtdLinhasPorPacote) : "—"}</td>
<td class="num">${record.qtdColunasPorPacote ? formatNumber(record.qtdColunasPorPacote) : "—"}</td>
<td class="num">${formatNumber(record.qtdTotalContada)}</td>
<td class="num">${formatVolumeM3(record.medida, record.qtdTotalContada)}</td>
<td class="actions-col">
    <div class="row-actions">
        <button type="button" class="btn-icon edit edit-box-record" data-id="${escapeHTML(record.id)}">Editar</button>
        <button type="button" class="btn-icon delete delete-box-record" data-id="${escapeHTML(record.id)}">Excluir</button>
    </div>
</td>
</tr>
`).join("");
document.getElementById("empty-box-records").classList.toggle("hidden", records.length > 0);

tbody.querySelectorAll(".edit-box-record").forEach((button) => {
button.addEventListener("click", () => startEdit(button.dataset.id));
});
tbody.querySelectorAll(".delete-box-record").forEach((button) => {
button.addEventListener("click", () => deleteRecord(button.dataset.id));
});
}

document.getElementById("btn-cancel-edit").addEventListener("click", resetForm);

// Render Excel-like Table & KPIs
function getFilteredRecords() {
const fCliente = document.getElementById("filter-cliente").value;
const fTipo = document.getElementById("filter-tipo").value;
const fData = document.getElementById("filter-data").value;

return state.registros.filter((r) => {
if (fCliente && r.cliente !== fCliente) return false;
if (fTipo && r.tipoItem !== fTipo) return false;
if (fData && r.dataConferencia !== fData) return false;
return true;
});
}

function getMaterialTotals(records) {
const totals = new Map();
records.forEach((record) => {
const key = JSON.stringify([
record.cliente,
record.tipoItem,
getRecordBoxId(record),
record.modeloBoxId || "",
record.medida
]);
if (!totals.has(key)) {
totals.set(key, {
cliente: record.cliente,
boxName: getRecordBoxName(record) || "—",
itemType: getItemTypeLabel(record),
medida: record.medida,
registros: 0,
totalContado: 0,
totalM3: 0,
volumeCalculavel: true
});
}

const group = totals.get(key);
group.registros += 1;
group.totalContado += Number(record.qtdTotalContada || 0);
const volume = calculateVolumeM3(record.medida, record.qtdTotalContada);
if (volume === null) group.volumeCalculavel = false;
else group.totalM3 += volume;
});

return [...totals.values()].sort((a, b) =>
a.cliente.localeCompare(b.cliente, "pt-BR") ||
a.boxName.localeCompare(b.boxName, "pt-BR") ||
a.itemType.localeCompare(b.itemType, "pt-BR") ||
a.medida.localeCompare(b.medida, "pt-BR"));
}

function renderTable() {
const tbody = document.getElementById("tbody-conferencias");
const emptyState = document.getElementById("empty-state");
const filtered = getFilteredRecords();
const materialTotals = getMaterialTotals(filtered);

document.getElementById("badge-count").textContent = state.registros.length;
tbody.innerHTML = "";

filtered.forEach((r) => {
const tr = document.createElement("tr");
tr.innerHTML = `
<td>${formatDateBR(r.dataConferencia)}</td>
<td>${escapeHTML(r.conferente || "—")}</td>
<td><strong>${escapeHTML(r.cliente)}</strong></td>
<td>${escapeHTML(getRecordBoxName(r) || "—")}</td>
<td>${escapeHTML(getItemTypeLabel(r))}</td>
<td>${escapeHTML(r.medida)}</td>
<td class="num">${getRecordBoxId(r) && r.qtdPacotes === 0 && r.qtdPorPacote === 0 ? "—" : formatNumber(r.qtdPacotes)}</td>
<td class="num">${r.qtdLinhasPorPacote ? formatNumber(r.qtdLinhasPorPacote) : "—"}</td>
<td class="num">${r.qtdColunasPorPacote ? formatNumber(r.qtdColunasPorPacote) : "—"}</td>
<td class="num">${getRecordBoxId(r) && r.qtdPacotes === 0 && r.qtdPorPacote === 0 ? "—" : formatNumber(r.qtdPorPacote)}</td>
<td class="num"><strong>${formatNumber(r.qtdTotalContada)}</strong></td>
<td class="num">${formatVolumeM3(r.medida, r.qtdTotalContada)}</td>
<td class="actions-col">
    <div class="row-actions">
        <button type="button" class="btn-icon edit" data-id="${escapeHTML(r.id)}">Editar</button>
        <button type="button" class="btn-icon delete" data-id="${escapeHTML(r.id)}">Excluir</button>
    </div>
</td>
`;
tbody.appendChild(tr);
});

const clients = new Set(filtered.map((record) => record.cliente));
const materials = new Set(filtered.map((record) =>
JSON.stringify([record.tipoItem, getRecordBoxId(record), record.modeloBoxId || "", record.medida])
));
document.getElementById("kpi-registros").textContent = formatNumber(filtered.length);
document.getElementById("kpi-clientes").textContent = formatNumber(clients.size);
document.getElementById("kpi-materiais").textContent = formatNumber(materials.size);

const summaryBody = document.getElementById("tbody-resumo-materiais");
summaryBody.innerHTML = materialTotals.map((group) => `
<tr>
<td><strong>${escapeHTML(group.cliente)}</strong></td>
<td>${escapeHTML(group.boxName)}</td>
<td>${escapeHTML(group.itemType)}</td>
<td>${escapeHTML(group.medida)}</td>
<td class="num">${formatNumber(group.registros)}</td>
<td class="num"><strong>${formatNumber(group.totalContado)}</strong></td>
<td class="num">${group.volumeCalculavel ? formatVolumeValue(group.totalM3) : "—"}</td>
</tr>
`).join("");
document.getElementById("empty-summary").classList.toggle("hidden", materialTotals.length > 0);

emptyState.classList.toggle("hidden", filtered.length > 0);

// Bind Edit & Delete
tbody.querySelectorAll(".btn-icon.edit").forEach((btn) => {
btn.addEventListener("click", () => startEdit(btn.dataset.id));
});
tbody.querySelectorAll(".btn-icon.delete").forEach((btn) => {
btn.addEventListener("click", () => deleteRecord(btn.dataset.id));
});
}

function escapeHTML(str) {
return String(str || "")
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;");
}

function startEdit(id) {
const r = state.registros.find((item) => item.id === id);
if (!r) return;

const boxId = getRecordBoxId(r);
const box = getRecordBox(r);
const isBoxEntry = Boolean(boxId);
const selectedType = isBoxEntry
? `${BOX_ENTRY_VALUE_PREFIX}${boxId}`
: r.modeloBoxId
? `${BOX_MODEL_VALUE_PREFIX}${r.modeloBoxId}`
: `${LEGACY_TYPE_VALUE_PREFIX}${r.tipoItem}`;
renderConferenceTypeSelect(selectedType);
renderItemTypeSelect(r.tipoItem);
document.getElementById("edit-id").value = r.id;
document.getElementById("select-cliente").value = r.cliente;
document.getElementById("select-tipo").value = selectedType;
renderMeasureSelect(r.medida);
inputPacotes.value = r.qtdPacotes;
inputUnidPacote.value = r.qtdPorPacote;
inputLinhasPacote.value = r.qtdLinhasPorPacote || "";
inputColunasPacote.value = r.qtdColunasPorPacote || "";
inputUnidPacote.readOnly = Boolean(r.qtdLinhasPorPacote && r.qtdColunasPorPacote);
inputTotal.value = r.qtdTotalContada;
updateVolumePreview();
inputConferenceDate.value = formatDateBR(r.dataConferencia);
conferenceDatePicker.value = r.dataConferencia;
document.getElementById("input-conferente").value = r.conferente || "";
inputReceiptDate.value = r.dataRecebimento ? formatDateBR(r.dataRecebimento) : "";
receiptDatePicker.value = r.dataRecebimento || "";

manualTotalOverride = r.qtdTotalManual === undefined
? r.qtdTotalContada !== r.qtdPacotes * r.qtdPorPacote
: r.qtdTotalManual;
updateTotalModeControls();

document.getElementById("form-title").textContent = isBoxEntry
? `Editando ${box.name}`
: "Editando Conferência anterior";
document.getElementById("btn-submit").textContent = isBoxEntry ? "Atualizar Box" : "Atualizar registro";
document.getElementById("btn-cancel-edit").classList.remove("hidden");
switchTab("tab-lancamento");
}

function deleteRecord(id) {
if (!confirm("Deseja realmente excluir este lançamento?")) return;
state.registros = state.registros.filter((r) => r.id !== id);
saveState();
renderTable();
renderBoxHistory();
renderDashboard();
showToast("Registro excluído.");
}

function createEntryId(prefix) {
return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderProductionClientSelect(selectedClient = document.getElementById("production-client").value) {
fillSelect(
document.getElementById("production-client"),
state.clientes,
"Selecione um cliente...",
selectedClient
);
}

function getDefaultProductionMeasure(client, itemType) {
return client && itemType
? state.medidasPadraoPorClienteETipo[client]?.[itemType] || ""
: "";
}

function renderProductionComponentRows(components = [{}]) {
const container = document.getElementById("production-components");
container.innerHTML = "";
const rows = components.length ? components : [{}];

rows.forEach((component) => {
const row = document.createElement("div");
row.className = "production-component-row";

const typeLabel = document.createElement("label");
typeLabel.textContent = "Tipo de item";
const typeSelect = document.createElement("select");
typeSelect.setAttribute("aria-label", "Tipo de item do componente");
typeSelect.required = true;
fillSelect(typeSelect, state.tipos, "Selecione um tipo...", component.tipoItem || "");
typeLabel.appendChild(typeSelect);

const measureLabel = document.createElement("label");
measureLabel.textContent = "Medida";
const measureSelect = document.createElement("select");
measureSelect.setAttribute("aria-label", "Medida do componente");
measureSelect.required = true;
const client = document.getElementById("production-client").value;
const initialMeasure = component.medida ||
getDefaultProductionMeasure(client, component.tipoItem);
fillAvailableMeasureSelect(measureSelect, client, component.tipoItem, initialMeasure, Boolean(component.medida));
measureLabel.appendChild(measureSelect);

const quantityLabel = document.createElement("label");
quantityLabel.textContent = "Quantidade por pallet";
const quantityInput = document.createElement("input");
quantityInput.type = "number";
quantityInput.inputMode = "numeric";
quantityInput.min = "1";
quantityInput.step = "1";
quantityInput.required = true;
quantityInput.value = component.quantidadePorPallet || "";
quantityInput.setAttribute("aria-label", "Quantidade necessária por pallet");
quantityLabel.appendChild(quantityInput);

const removeButton = document.createElement("button");
removeButton.type = "button";
removeButton.className = "btn btn-ghost btn-sm production-remove-component";
removeButton.textContent = "Remover";
removeButton.disabled = rows.length === 1;
removeButton.addEventListener("click", () => {
row.remove();
if (!container.querySelector(".production-component-row")) renderProductionComponentRows();
});

typeSelect.addEventListener("change", () => {
const assignedMeasure = getDefaultProductionMeasure(
document.getElementById("production-client").value,
typeSelect.value
);
fillAvailableMeasureSelect(
measureSelect,
document.getElementById("production-client").value,
typeSelect.value,
assignedMeasure
);
});

row.append(typeLabel, measureLabel, quantityLabel, removeButton);
container.appendChild(row);
});
}

function refreshProductionComponentOptions() {
const container = document.getElementById("production-components");
if (!container) return;
container.querySelectorAll(".production-component-row").forEach((row) => {
const typeSelect = row.querySelector("label:nth-child(1) select");
const measureSelect = row.querySelector("label:nth-child(2) select");
const currentType = typeSelect.value;
const currentMeasure = measureSelect.value;
fillSelect(typeSelect, state.tipos, "Selecione um tipo...", currentType);
const assignedMeasure = getDefaultProductionMeasure(
document.getElementById("production-client").value,
currentType
);
fillAvailableMeasureSelect(
measureSelect,
document.getElementById("production-client").value,
currentType,
currentMeasure || assignedMeasure,
Boolean(currentMeasure)
);
});
}

function collectProductionComponents() {
return [...document.querySelectorAll("#production-components .production-component-row")].map((row) => ({
tipoItem: row.querySelector("label:nth-child(1) select").value,
medida: row.querySelector("label:nth-child(2) select").value,
quantidadePorPallet: Number(row.querySelector("label:nth-child(3) input").value)
}));
}

function getOrCreateProductionInventoryItem(items, component) {
const normalizedName = component.tipoItem.trim().toLocaleLowerCase("pt-BR");
const normalizedMeasure = component.medida.trim().toLocaleLowerCase("pt-BR");
let item = items.find((candidate) =>
candidate.nome.trim().toLocaleLowerCase("pt-BR") === normalizedName &&
(candidate.medida || "").trim().toLocaleLowerCase("pt-BR") === normalizedMeasure
);
if (!item) {
item = {
id: createEntryId("production-material"),
nome: component.tipoItem,
categoria: "outro",
unidade: "",
medida: component.medida
};
items.push(item);
}
return item;
}

function renderProductionRecipes() {
const tbody = document.getElementById("tbody-production-recipes");
if (!tbody) return;
tbody.innerHTML = "";
const dailyStock = getDailyStockSummary();
state.receitasProducao.forEach((recipe) => {
const availability = getProductionAvailability(recipe, dailyStock.balances);
const capacity = state.capacidadesCarga.find((entry) => entry.cliente === recipe.cliente);
const row = document.createElement("tr");
const palletCell = document.createElement("td");
palletCell.textContent = recipe.nome;
const clientCell = document.createElement("td");
clientCell.textContent = recipe.cliente;
const componentsCell = document.createElement("td");
componentsCell.textContent = recipe.componentes.map((component) =>
`${component.quantidadePorPallet} × ${component.tipoItem} (${component.medida})`
).join("; ");
const palletsCell = document.createElement("td");
palletsCell.className = "num";
palletsCell.textContent = formatNumber(availability.possiblePallets);
const loadsCell = document.createElement("td");
loadsCell.className = "num";
loadsCell.textContent = capacity
? formatNumber(Math.ceil(availability.possiblePallets / capacity.palletsPorCarga))
: "Cadastre a capacidade";
const actionsCell = document.createElement("td");
actionsCell.className = "actions-col";
const editButton = document.createElement("button");
editButton.type = "button";
editButton.className = "btn-icon edit";
editButton.textContent = "Editar";
editButton.addEventListener("click", () => editProductionRecipe(recipe.id));
const deleteButton = document.createElement("button");
deleteButton.type = "button";
deleteButton.className = "btn-icon delete";
deleteButton.textContent = "Excluir";
deleteButton.addEventListener("click", () => deleteProductionRecipe(recipe.id));
actionsCell.append(editButton, deleteButton);
row.append(palletCell, clientCell, componentsCell, palletsCell, loadsCell, actionsCell);
tbody.appendChild(row);
});
document.getElementById("empty-production-recipes").classList.toggle("hidden", state.receitasProducao.length > 0);
renderLoadCapacities();
}

function updateLoadCapacityInput() {
const client = document.getElementById("client-load-capacity-client").value;
const capacity = state.capacidadesCarga.find((entry) => entry.cliente === client);
document.getElementById("client-pallets-per-load").value = capacity ? capacity.palletsPorCarga : "";
}

function renderLoadCapacities() {
const tbody = document.getElementById("tbody-client-load-capacities");
if (!tbody) return;
tbody.innerHTML = "";
state.capacidadesCarga.forEach((capacity) => {
const row = document.createElement("tr");
const clientCell = document.createElement("td");
clientCell.textContent = capacity.cliente;
const quantityCell = document.createElement("td");
quantityCell.className = "num";
quantityCell.textContent = formatNumber(capacity.palletsPorCarga);
const actionsCell = document.createElement("td");
actionsCell.className = "actions-col";
const editButton = document.createElement("button");
editButton.type = "button";
editButton.className = "btn-icon edit";
editButton.textContent = "Editar";
editButton.addEventListener("click", () => {
document.getElementById("client-load-capacity-client").value = capacity.cliente;
updateLoadCapacityInput();
document.getElementById("client-load-capacity-form").scrollIntoView({ behavior: "smooth", block: "center" });
});
const deleteButton = document.createElement("button");
deleteButton.type = "button";
deleteButton.className = "btn-icon delete";
deleteButton.textContent = "Excluir";
deleteButton.addEventListener("click", () => {
if (!window.confirm(`Excluir a capacidade de carga de "${capacity.cliente}"?`)) return;
const nextCapacities = state.capacidadesCarga.filter((entry) => entry.cliente !== capacity.cliente);
if (!saveState({ ...state, capacidadesCarga: nextCapacities })) return;
state.capacidadesCarga = nextCapacities;
updateLoadCapacityInput();
renderLoadCapacities();
renderDashboard();
});
actionsCell.append(editButton, deleteButton);
row.append(clientCell, quantityCell, actionsCell);
tbody.appendChild(row);
});
document.getElementById("empty-client-load-capacities").classList.toggle("hidden", state.capacidadesCarga.length > 0);
}

function getProductionAvailability(recipe, dailyBalances) {
const components = recipe.componentes.map((component) => {
const available = Math.max(0, dailyBalances.get(
getProductionClientStockKey(recipe.cliente, component.tipoItem, component.medida)
) || 0);
return {
...component,
available,
possiblePallets: Math.floor(available / component.quantidadePorPallet)
};
});
return {
components,
possiblePallets: Math.min(...components.map((component) => component.possiblePallets))
};
}

function renderProductionDashboard(dailyBalances, dailyVolumes) {
const tbody = document.getElementById("tbody-production-dashboard");
if (!tbody) return;
tbody.innerHTML = "";
state.receitasProducao.forEach((recipe) => {
const capacity = state.capacidadesCarga.find((entry) => entry.cliente === recipe.cliente);
const availability = getProductionAvailability(recipe, dailyBalances);
const row = document.createElement("tr");
const palletCell = document.createElement("td");
palletCell.textContent = recipe.nome;
const clientCell = document.createElement("td");
clientCell.textContent = recipe.cliente;
const materialsCell = document.createElement("td");
materialsCell.innerHTML = availability.components.map((component) => {
const stockKey = getProductionClientStockKey(recipe.cliente, component.tipoItem, component.medida);
const volumeAvailable = dailyVolumes.get(stockKey);
const volumePerPallet = calculateVolumeM3(component.medida, component.quantidadePorPallet);
const volumeText = volumeAvailable === null || volumeAvailable === undefined || volumePerPallet === null
? ""
: `<br>${formatVolumeValue(volumeAvailable)} m³ disponível / ${formatVolumeValue(volumePerPallet)} m³ por pallet`;
return `${escapeHTML(component.tipoItem)} (${escapeHTML(component.medida)}): ` +
`${formatQuantity(component.available)} / ${formatQuantity(component.quantidadePorPallet)}` +
volumeText;
}).join("<br>");
const possibleCell = document.createElement("td");
possibleCell.className = "num";
possibleCell.textContent = formatNumber(availability.possiblePallets);
const loadsCell = document.createElement("td");
loadsCell.className = "num";
loadsCell.textContent = capacity
? formatNumber(Math.ceil(availability.possiblePallets / capacity.palletsPorCarga))
: "Cadastre a capacidade";
const statusCell = document.createElement("td");
const status = document.createElement("span");
status.className = availability.possiblePallets < 1 ? "production-status low" : "production-status ready";
status.textContent = availability.possiblePallets < 1 ? "Estoque baixo" : "Pode produzir";
statusCell.appendChild(status);
row.append(palletCell, clientCell, materialsCell, possibleCell, loadsCell, statusCell);
tbody.appendChild(row);
});
document.getElementById("empty-production-dashboard").classList.toggle("hidden", state.receitasProducao.length > 0);
}

function resetProductionForm() {
document.getElementById("production-recipe-form").reset();
document.getElementById("production-recipe-id").value = "";
document.getElementById("production-form-title").textContent = "Cadastrar composição de pallet";
document.getElementById("btn-save-production").textContent = "Salvar composição";
document.getElementById("btn-cancel-production-edit").classList.add("hidden");
renderProductionClientSelect("");
renderProductionComponentRows();
}

function editProductionRecipe(recipeId) {
const recipe = state.receitasProducao.find((entry) => entry.id === recipeId);
if (!recipe) return;
document.getElementById("production-recipe-id").value = recipe.id;
document.getElementById("production-pallet-name").value = recipe.nome;
renderProductionClientSelect(recipe.cliente);
renderProductionComponentRows(recipe.componentes);
document.getElementById("production-form-title").textContent = `Editando ${recipe.nome}`;
document.getElementById("btn-save-production").textContent = "Atualizar composição";
document.getElementById("btn-cancel-production-edit").classList.remove("hidden");
document.getElementById("production-recipe-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteProductionRecipe(recipeId) {
const recipe = state.receitasProducao.find((entry) => entry.id === recipeId);
if (!recipe || !window.confirm(`Excluir a composição de "${recipe.nome}"?`)) return;
const recipes = state.receitasProducao.filter((entry) => entry.id !== recipeId);
if (!saveState({ ...state, receitasProducao: recipes })) return;
state.receitasProducao = recipes;
renderProductionRecipes();
renderDashboard();
showToast("Composição removida. Os registros de estoque foram mantidos.");
}

function renderDashboard() {
const dailyStock = getDailyStockSummary();
const summary = dailyStock.rows;
document.getElementById("dash-boxes-conferidos").textContent = formatNumber(dailyStock.latestBoxes.length);
document.getElementById("dash-ultima-conferencia").textContent = dailyStock.latestDate
? formatDateBR(dailyStock.latestDate)
: "—";
document.getElementById("dash-itens").textContent = formatNumber(
summary.filter((row) => row.saldo > 0).length
);
document.getElementById("dash-itens-sem-saldo").textContent = formatNumber(
summary.filter((row) => row.saldo <= 0).length
);

const tbody = document.getElementById("tbody-saldo-estoque");
tbody.innerHTML = summary.map((row) => `
<tr>
<td>${escapeHTML(row.cliente || "Cliente não informado")}</td>
<td><strong>${escapeHTML(row.tipoItem || "Tipo não informado")}</strong></td>
<td>${escapeHTML(row.medida || "—")}</td>
<td class="num">${formatNumber(row.boxes)}</td>
<td class="num"><strong>${formatQuantity(row.saldo)}</strong></td>
<td class="num">${row.volumeCalculavel ? `${formatVolumeValue(row.volumeM3)} m³` : "—"}</td>
</tr>
`).join("");
document.getElementById("empty-stock").classList.toggle("hidden", summary.length > 0);
renderProductionDashboard(dailyStock.balances, dailyStock.volumes);
renderProductionRecipes();
}

document.getElementById("production-client").addEventListener("change", refreshProductionComponentOptions);
document.getElementById("client-load-capacity-client").addEventListener("change", updateLoadCapacityInput);
document.getElementById("client-load-capacity-form").addEventListener("submit", (event) => {
event.preventDefault();
const client = document.getElementById("client-load-capacity-client").value;
const palletsPerLoad = Number(document.getElementById("client-pallets-per-load").value);
if (!client || !Number.isSafeInteger(palletsPerLoad) || palletsPerLoad < 1) {
showToast("Informe o cliente e a quantidade inteira de pallets por carga.");
return;
}
const nextCapacities = [
...state.capacidadesCarga.filter((capacity) => capacity.cliente !== client),
{ cliente: client, palletsPorCarga: palletsPerLoad }
];
if (!saveState({ ...state, capacidadesCarga: nextCapacities })) return;
state.capacidadesCarga = nextCapacities;
renderLoadCapacities();
renderDashboard();
showToast(`Capacidade de carga de ${client} salva.`);
});
document.getElementById("btn-add-production-component").addEventListener("click", () => {
const components = collectProductionComponents();
renderProductionComponentRows(components.concat({}));
});

document.getElementById("btn-cancel-production-edit").addEventListener("click", resetProductionForm);

document.getElementById("production-recipe-form").addEventListener("submit", (event) => {
event.preventDefault();
const name = document.getElementById("production-pallet-name").value.trim();
const client = document.getElementById("production-client").value;
const components = collectProductionComponents();
const recipeId = document.getElementById("production-recipe-id").value;
if (!name || !client || !components.length) {
showToast("Informe o nome do pallet, cliente e pelo menos um material.");
return;
}
if (components.some((component) =>
!state.tipos.includes(component.tipoItem) ||
!state.medidas.includes(component.medida) ||
!Number.isSafeInteger(component.quantidadePorPallet) ||
component.quantidadePorPallet < 1
)) {
showToast("Confira o tipo, a medida e a quantidade inteira de cada material.");
return;
}
const componentKeys = components.map((component) =>
`${component.tipoItem.toLocaleLowerCase("pt-BR")}|${component.medida.toLocaleLowerCase("pt-BR")}`
);
if (new Set(componentKeys).size !== componentKeys.length) {
showToast("Cada tipo e medida deve aparecer uma única vez na composição.");
return;
}
if (state.receitasProducao.some((recipe) =>
recipe.id !== recipeId &&
recipe.cliente === client &&
recipe.nome.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR")
)) {
showToast("Este pallet já está cadastrado para o cliente.");
return;
}

const inventoryItems = [...state.itensEstoque];
const savedComponents = components.map((component) => {
const item = getOrCreateProductionInventoryItem(inventoryItems, component);
return { ...component, itemId: item.id };
});
const recipe = {
id: recipeId || createEntryId("pallet-recipe"),
nome: name,
cliente: client,
componentes: savedComponents
};
const recipes = recipeId
? state.receitasProducao.map((existing) => existing.id === recipeId ? recipe : existing)
: [...state.receitasProducao, recipe];
const nextState = {
...state,
itensEstoque: inventoryItems,
receitasProducao: recipes
};
if (!saveState(nextState)) return;
state = nextState;
resetProductionForm();
renderSelects();
renderProductionRecipes();
renderDashboard();
showToast(recipeId ? "Composição atualizada." : "Composição cadastrada.");
});

// Filters
["filter-cliente", "filter-tipo", "filter-data"].forEach((id) => {
document.getElementById(id).addEventListener("change", renderTable);
});

document.getElementById("btn-clear-filters").addEventListener("click", () => {
document.getElementById("filter-cliente").value = "";
document.getElementById("filter-tipo").value = "";
document.getElementById("filter-data").value = "";
renderTable();
});

// Exporta uma planilha Excel XML com cabeçalho, bordas e linhas alternadas.
document.getElementById("btn-export-excel").addEventListener("click", () => {
const rows = getFilteredRecords();
if (rows.length === 0) {
showToast("Não há registros para exportar.");
return;
}

const header = [
"Data de chegada da madeira",
"Tempo desde a chegada",
"Data da conferência diária",
"Conferente",
"Cliente",
"Box",
"Tipo de Item",
"Medida",
"Quantidade de Pacotes",
"Quantidade em Linhas por Pacote",
"Quantidade em Coluna por Pacote",
"Unidades por Pacote",
"Quantidade Total de Unidades",
"Volume Total (m³)"
];

const dataRows = rows.map((r) => [
formatDateBR(r.dataRecebimento),
formatStorageDuration(r.dataRecebimento),
formatDateBR(r.dataConferencia),
String(r.conferente || ""),
String(r.cliente),
String(getRecordBoxName(r) || "—"),
String(getItemTypeLabel(r)),
String(r.medida),
r.qtdPacotes,
r.qtdLinhasPorPacote || "",
r.qtdColunasPorPacote || "",
r.qtdPorPacote,
r.qtdTotalContada,
formatVolumeM3(r.medida, r.qtdTotalContada)
]);
const xmlEscape = (value) => String(value)
.replace(/&/g, "&amp;")
.replace(/</g, "&lt;")
.replace(/>/g, "&gt;")
.replace(/"/g, "&quot;");
const worksheetRows = [header, ...dataRows].map((row, rowIndex) => {
const style = rowIndex === 0 ? ' ss:StyleID="Header"' : rowIndex % 2 === 0 ? ' ss:StyleID="Alternate"' : "";
const cells = row.map((value, cellIndex) => {
const numeric = rowIndex > 0 && cellIndex >= 8 && cellIndex <= 12 &&
value !== "" && Number.isFinite(Number(value));
const type = numeric ? "Number" : "String";
return `<Cell><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
}).join("");
return `<Row${style}>${cells}</Row>`;
}).join("");
const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Bottom"/><Font ss:FontName="Calibri" ss:Size="11"/></Style>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#14532D" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9CA3AF"/></Borders></Style>
  <Style ss:ID="Alternate"><Interior ss:Color="#F0FDF4" ss:Pattern="Solid"/></Style>
 </Styles>
 <Worksheet ss:Name="Conferências">
  <Table>${worksheetRows}</Table>
  <x:AutoFilter x:Range="R1C1:R${dataRows.length + 1}C${header.length}"/>
 </Worksheet>
</Workbook>`;

const blob = new Blob(["\uFEFF", workbook], { type: "application/vnd.ms-excel;charset=utf-8;" });
downloadBlob(blob, `conferencia_madeiras_${getTodayISO()}.xls`);
showToast("Tabela formatada exportada para o Excel!");
});

// Backup & Restore JSON
document.getElementById("btn-export-json").addEventListener("click", () => {
const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
downloadBlob(blob, `backup_conferencia_${getTodayISO()}.json`);
showToast("Backup JSON baixado!");
});

document.getElementById("input-import-json").addEventListener("change", (e) => {
const file = e.target.files[0];
if (!file) return;
if (!window.confirm("Restaurar este backup substituirá os dados atuais. Deseja continuar?")) {
e.target.value = "";
return;
}

const reader = new FileReader();
reader.onload = () => {
try {
const imported = applyImportedCsvData(normalizeState(JSON.parse(reader.result), state));
if (!saveState(imported)) return;
state = imported;
renderSelects();
renderStandardLists();
renderTable();
renderBoxHistory();
renderDashboard();
renderProductionRecipes();
showToast("Backup restaurado com sucesso!");
} catch (error) {
console.error("Falha ao restaurar o backup.", error);
showToast("Arquivo de backup inválido ou corrompido.");
}
};
reader.onerror = () => {
console.error("Não foi possível ler o arquivo de backup.", reader.error);
showToast("Não foi possível ler o arquivo selecionado.");
};
reader.readAsText(file);
e.target.value = "";
});

function downloadBlob(blob, filename) {
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Register Service Worker for offline PWA
if ("serviceWorker" in navigator) {
window.addEventListener("load", () => {
navigator.serviceWorker.register("./sw.js").catch((error) => {
console.error("Não foi possível ativar o modo offline.", error);
showToast("Modo offline indisponível. Abra pelo endereço HTTPS ou localhost.");
});
});
}

// Init
inputConferenceDate.value = formatDateBR(getTodayISO());
conferenceDatePicker.value = getTodayISO();
receiptDatePicker.max = getTodayISO();
renderSelects();
renderStandardLists();
renderTable();
renderBoxHistory();
renderDashboard();
renderProductionComponentRows();
renderProductionRecipes();
initializeSyncControls();
