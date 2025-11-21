export function info(obj: any) {
  console.log(JSON.stringify({ level: "info", ...obj }));
}
export function error(obj: any) {
  console.error(JSON.stringify({ level: "error", ...obj }));
}
