
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function response(
  body: Record<string, unknown>,
  status = 200
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders,
    });
  }

  if (req.method !== 'POST') {
    return response({
      error: 'Método não permitido.',
    }, 405);
  }

  try {
    const supabaseUrl =
      Deno.env.get('SUPABASE_URL');

    const serviceRoleKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const siteUrl =
      Deno.env.get('BARBER_SITE_URL');

    if (!supabaseUrl || !serviceRoleKey || !siteUrl) {
      return response({
        error: 'Servidor não configurado.',
      }, 500);
    }

    const authorization =
      req.headers.get('Authorization');

    if (!authorization?.startsWith('Bearer ')) {
      return response({
        error: 'Usuário não autenticado.',
      }, 401);
    }

    const token = authorization.slice(7);

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Validar a identidade do solicitante.

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return response({
        error: 'Sessão inválida.',
      }, 401);
    }

    // Verificar se o usuário é administrador.

    const {
      data: adminProfile,
      error: adminError,
    } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (adminError || adminProfile?.role !== 'admin') {
      return response({
        error: 'Acesso não autorizado.',
      }, 403);
    }

    // Receber e validar os dados.

    let body;

    try {
      body = await req.json();
    } catch {
      return response({
        error: 'Dados inválidos.',
      }, 400);
    }

    if (!body || typeof body !== 'object') {
      return response({
        error: 'Dados inválidos.',
      }, 400);
    }

    const professionalId =
      typeof body.professionalId === 'string'
        ? body.professionalId.trim()
        : '';

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    const phone =
      typeof body.phone === 'string'
        ? body.phone.replace(/\D/g, '')
        : '';

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!uuidRegex.test(professionalId)) {
      return response({
        error: 'Profissional inválido.',
      }, 400);
    }

    if (!emailRegex.test(email) || email.length > 254) {
      return response({
        error: 'E-mail inválido.',
      }, 400);
    }

    if (phone && !/^\d{10,11}$/.test(phone)) {
      return response({
        error: 'Telefone inválido.',
      }, 400);
    }

    // Consultar o profissional.

    const {
      data: professional,
      error: professionalError,
    } = await supabaseAdmin
      .from('professionals')
      .select('id, name, active, profile_id')
      .eq('id', professionalId)
      .maybeSingle();

    if (professionalError) {
      return response({
        error: 'Não foi possível consultar o profissional.',
      }, 500);
    }

    if (!professional) {
      return response({
        error: 'Profissional não encontrado.',
      }, 404);
    }

    if (!professional.active) {
      return response({
        error: 'O profissional está inativo.',
      }, 409);
    }

    if (professional.profile_id) {
      return response({
        error: 'Este profissional já possui uma conta.',
      }, 409);
    }

    // Enviar convite de acesso.

    const redirectTo = new URL(
      '/definir-senha',
      siteUrl
    ).toString();

    const {
      data: invited,
      error: inviteError,
    } = await supabaseAdmin.auth.admin
      .inviteUserByEmail(email, {
        data: {
          full_name: professional.name,
          phone: phone || null,
        },
        redirectTo,
      });

    if (inviteError || !invited.user) {
      console.error(
        'Falha no convite:',
        inviteError?.code
      );

      return response({
        error:
          'Não foi possível enviar o convite. ' +
          'Verifique o e-mail e as configurações de envio.',
      }, 400);
    }

    // Vincular a conta e atualizar suas permissões.

    const { error: linkError } =
      await supabaseAdmin.rpc(
        'link_professional_account',
        {
          p_admin_id: user.id,
          p_professional_id: professional.id,
          p_user_id: invited.user.id,
        }
      );

    if (linkError) {
      console.error(
        'Falha na vinculação:',
        linkError.code,
        invited.user.id
      );

      return response({
        error:
          'O convite foi criado, mas a vinculação ' +
          'não pôde ser confirmada. ' +
          'Verifique a conta antes de tentar novamente.',
        requiresReview: true,
      }, 500);
    }

    return response({
      success: true,
      message:
        'Conta profissional vinculada. Convite enviado.',
      professionalId: professional.id,
      userId: invited.user.id,
    }, 201);

  } catch (error) {
    console.error(
      'Erro interno:',
      error instanceof Error
        ? error.name
        : 'UnknownError'
    );

    return response({
      error: 'Erro interno do servidor.',
    }, 500);
  }
});
