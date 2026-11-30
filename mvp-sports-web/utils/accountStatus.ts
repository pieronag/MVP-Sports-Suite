// Estados de cuenta que no pueden operar. La administración suspende con "suspended"; el personal dado de baja
// queda "inactive"; algunas cuentas antiguas usan "disabled". Antes cada servidor revisaba solo uno de ellos.
const BLOCKED = ["suspended", "inactive", "disabled", "suspendido", "inactivo"];

export const isBlockedStatus = (status: unknown) => BLOCKED.includes(String(status || "").trim().toLowerCase());
