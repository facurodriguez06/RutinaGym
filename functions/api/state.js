import state from "../../api/state.js";

export async function onRequest({ request, env = {} }) {
  const headers = new Headers();
  let response;
  const res = {
    statusCode: 200,
    setHeader: (name, value) => headers.set(name, value),
    end(body) {
      response = new Response(body ?? null, { status: this.statusCode, headers });
    },
  };
  await state.createConfiguredStateHandler(env)(request, res);
  return response;
}
