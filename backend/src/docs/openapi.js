const openapi = {
  openapi: '3.2.1',
  info: {
    title: 'RelayVault API',
    version: '1.0.0',
    description: `Secure, time-limited handoffs and recurring safety check-ins. Handoff instructions are returned only after a valid redemption token; check-in instructions are released only to confirmed contacts after the grace period ends.

A missed check-in is not proof of an emergency. RelayVault does not contact emergency services.

Errors use the documented error envelope. Every response includes an \`X-Request-Id\` header.

All /api/v1 routes share a limit of 300 requests per 15 minutes per client IP; selected routes have stricter limits. Rate-limit responses include \`RateLimit\` and \`RateLimit-Policy\` headers.`,
  },
  servers: [{ url: '/api/v1', description: 'Current API' }],
  tags: [
    { name: 'Authentication', description: 'Account registration, login, sessions, email changes, Google sign-in, and multi-factor authentication.' },
    { name: 'Handoffs', description: 'Owner-managed, time-limited instruction packets and recipient redemption.' },
    { name: 'Safety check-ins', description: 'Recurring check-in schedules, trusted contacts, and time-limited instruction release.' },
    { name: 'Health', description: 'Process liveness, dependency readiness, and operational metrics.' },
  ],
  security: [{ bearerAuth: [] }],
  paths: {
    ...authPaths(),
    '/health/live': {
      servers: [{ url: '/', description: 'Root-level health endpoint' }],
      get: {
        security: [],
        tags: ['Health'],
        summary: 'Check whether the API process is responding',
        operationId: 'checkLiveness',
        responses: {
          '200': {
            description: 'The API process is responding',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' }, example: { status: 'ok' } } },
          },
        },
      },
    },
    '/health/ready': {
      servers: [{ url: '/', description: 'Root-level health endpoint' }],
      get: {
        security: [],
        tags: ['Health'],
        summary: 'Check whether the API can serve requests',
        operationId: 'checkReadiness',
        responses: {
          '200': {
            description: 'MongoDB, Redis, the email outbox worker, and the safety check-in worker are ready',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' }, example: { status: 'ready' } } },
          },
          '503': {
            description: 'One or more required dependencies are unavailable',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/HealthResponse' }, example: { status: 'not-ready' } } },
          },
        },
      },
    },
    '/health/metrics': {
      servers: [{ url: '/', description: 'Root-level health endpoint' }],
      get: {
        security: [{ metricsToken: [] }, {}],
        tags: ['Health'],
        summary: 'Read operational metrics',
        description: 'Send METRICS_TOKEN as a bearer token in the Authorization header. Production configuration requires it; outside production, an unset token leaves this endpoint unauthenticated.',
        operationId: 'getHealthMetrics',
        responses: {
          '200': response('Metrics snapshot returned', 'MetricsResponse'),
          '401': {
            description: 'METRICS_TOKEN is configured and the bearer token is missing or invalid',
            content: { 'text/plain': { schema: { type: 'string' }, example: 'Unauthorized' } },
          },
          default: { $ref: '#/components/responses/Error' },
        },
      },
    },
    '/instructions': {
      delete: {
        tags: ['Handoffs', 'Safety check-ins'],
        summary: 'Delete all of the authenticated user’s instructions',
        description: 'Requires recent authentication. Deletes every shared handoff and the scheduled check-in instruction, including their attachments, access tokens, and queued emails, in one transaction.',
        operationId: 'deleteAllInstructions',
        responses: { '200': response('All instructions deleted', 'InstructionDeletionResponse'), ...errorResponses() },
      },
    },
    '/instructions/bulk-delete': {
      post: {
        tags: ['Handoffs', 'Safety check-ins'],
        summary: 'Delete instructions matching the user’s current list filters',
        description: 'Requires recent authentication. Deletes the supplied handoff IDs that belong to the authenticated user and optionally their scheduled instructions, in one transaction. Clients should send all matching rows, including matches on other pages.',
        operationId: 'deleteMatchingInstructions',
        requestBody: jsonBody({ $ref: '#/components/schemas/DeleteMatchingInstructionsRequest' }),
        responses: { '200': response('Matching instruction deletion result returned', 'InstructionDeletionResponse'), ...errorResponses() },
      },
    },
    '/handoffs': {
      get: { tags: ['Handoffs'], summary: 'List the authenticated user\'s handoffs', operationId: 'listHandoffs', responses: { '200': { description: 'Handoffs returned', content: { 'application/json': { schema: { type: 'object', required: ['handoffs'], properties: { handoffs: { type: 'array', items: { $ref: '#/components/schemas/Handoff' } } } } } } }, ...errorResponses() } },
      post: { tags: ['Handoffs'], summary: 'Create a draft handoff', operationId: 'createHandoff', requestBody: jsonBody({ $ref: '#/components/schemas/CreateHandoffRequest' }), responses: { '201': response('Handoff created', 'HandoffResponse'), ...errorResponses() } },
    },
    '/handoffs/{id}': {
      parameters: [pathId()],
      get: { tags: ['Handoffs'], summary: 'Get a handoff', operationId: 'getHandoff', responses: { '200': response('Handoff returned', 'SingleHandoffResponse'), ...errorResponses() } },
      patch: { tags: ['Handoffs'], summary: 'Edit a draft handoff', description: 'Requires recent authentication. Only an unviewed draft can be edited.', operationId: 'updateHandoff', requestBody: jsonBody({ $ref: '#/components/schemas/UpdateHandoffRequest' }), responses: { '200': response('Handoff updated', 'HandoffResponse'), ...errorResponses() } },
      delete: { tags: ['Handoffs'], summary: 'Delete a handoff and its access links', description: 'Requires recent authentication. Removes the handoff, attachments, recipient tokens, and queued emails.', operationId: 'deleteHandoff', responses: { '200': response('Handoff deletion result returned', 'InstructionDeletionResult'), ...errorResponses() } },
    },
    '/handoffs/{id}/share': handoffAction('Share a handoff and queue a unique opening link for each recipient', 'shareHandoff'),
    '/handoffs/{id}/resend': handoffAction('Generate unique recipient links and resend a handoff', 'resendHandoff'),
    '/handoffs/{id}/revoke': handoffAction('Revoke a handoff', 'revokeHandoff'),
    '/handoffs/{id}/delivery': { parameters: [pathId()], get: { tags: ['Handoffs'], summary: 'Get per-recipient email delivery status', operationId: 'getHandoffDelivery', responses: { '200': response('Delivery status returned', 'DeliveryResponse'), ...errorResponses() } } },
    '/handoffs/{id}/sections/{sectionId}/attachments': {
      parameters: [pathId(), { name: 'sectionId', in: 'path', required: true, description: 'Section ID returned in the draft handoff response.', schema: { type: 'string', format: 'uuid' } }],
      post: {
        tags: ['Handoffs'],
        summary: 'Upload an encrypted file to a private draft section',
        operationId: 'uploadHandoffAttachment',
        parameters: [
          { name: 'X-Attachment-Name', in: 'header', required: true, description: 'URL-encoded original file name; encrypted before storage.', schema: { type: 'string', maxLength: 2048 } },
          { name: 'X-Upload-Id', in: 'header', required: true, description: 'Stable client-generated UUID used to make upload retries idempotent.', schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          description: 'PDF, PNG, or JPEG; up to 5 MB per file and 20 MB total across 5 files.',
          content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
        },
        responses: {
          '201': {
            description: 'Encrypted attachment saved',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['message', 'attachment'],
                  properties: {
                    message: { type: 'string' },
                    attachment: {
                      type: 'object',
                      required: ['id', 'sectionId', 'size'],
                      properties: {
                        id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' },
                        sectionId: { type: 'string', maxLength: 64 },
                        size: { type: 'integer', minimum: 1, maximum: 5242880 },
                      },
                    },
                  },
                },
              },
            },
          },
          ...errorResponses(),
        },
      },
    },
    '/handoffs/attachments/{token}': {
      parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string', minLength: 40 } }],
      get: {
        security: [],
        tags: ['Handoffs'],
        summary: 'Download an attachment using a recipient-scoped, time-limited token',
        operationId: 'downloadHandoffAttachment',
        responses: {
          '200': {
            description: 'Decrypted attachment returned as a download',
            headers: {
              'Cache-Control': { schema: { type: 'string', example: 'no-store' } },
              'X-Content-Type-Options': { schema: { type: 'string', example: 'nosniff' } },
              'Content-Security-Policy': { schema: { type: 'string', example: "default-src 'none'; sandbox" } },
              'Content-Disposition': { description: 'Attachment download name, encoded using the filename* parameter.', schema: { type: 'string', example: "attachment; filename*=UTF-8''instructions.pdf" } },
            },
            content: {
              'application/pdf': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
            },
          },
          ...errorResponses(),
        },
      },
    },
    '/handoffs/redeem/{token}': { parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string', minLength: 40 } }], post: { security: [], tags: ['Handoffs'], summary: 'Redeem a one-time handoff token', operationId: 'redeemHandoff', responses: { '200': response('Handoff instructions returned', 'RedeemedHandoff'), ...errorResponses() } } },
    '/safety-check-ins': {
      get: { tags: ['Safety check-ins'], summary: 'Get the authenticated user’s check-in schedule', operationId: 'getSafetyCheckIn', responses: { '200': response('Check-in schedule returned', 'SafetyCheckInResponse'), ...errorResponses() } },
      put: { tags: ['Safety check-ins'], summary: 'Create or update the recurring check-in schedule', description: 'The first save creates an inactive setup draft. Recent authentication is required to change a saved schedule. Authenticated contact-management operations also require recent authentication. A schedule starts after the first contact confirms their email.', operationId: 'updateSafetyCheckIn', requestBody: jsonBody({ $ref: '#/components/schemas/SafetyCheckInConfig' }), responses: { '200': response('Check-in schedule saved', 'SafetyCheckInResponse'), ...errorResponses() } },
      delete: { tags: ['Safety check-ins'], summary: 'Delete scheduled instructions and revoke release links', description: 'Requires recent authentication. Removes the schedule, encrypted instructions, attachments, release tokens, and queued emails.', operationId: 'deleteScheduledInstructions', responses: { '200': response('Scheduled instruction deletion result returned', 'InstructionDeletionResult'), ...errorResponses() } },
    },
    '/safety-check-ins/attachments': { post: { tags: ['Safety check-ins'], summary: 'Upload an encrypted attachment shared with every confirmed contact', description: 'Requires recent authentication once a contact has confirmed or the schedule has moved beyond setup.', operationId: 'uploadSafetyCheckInAttachment', parameters: [{ name: 'X-Attachment-Name', in: 'header', required: true, description: 'URL-encoded original file name; encrypted before storage.', schema: { type: 'string', maxLength: 2048 } }, { name: 'X-Upload-Id', in: 'header', required: true, description: 'UUID used to make retries idempotent.', schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } }, description: 'PDF, PNG, or JPEG; 5 MB per file and 20 MB total across 5 files.' }, responses: { '201': response('Attachment encrypted and saved', 'SafetyAttachmentResponse'), ...errorResponses() } } },
    '/safety-check-ins/attachments/{attachmentId}': { parameters: [{ name: 'attachmentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }], delete: { tags: ['Safety check-ins'], summary: 'Remove an attachment from scheduled instructions', description: 'Requires recent authentication once a contact has confirmed or the schedule has moved beyond setup.', operationId: 'removeSafetyCheckInAttachment', responses: { '200': response('Attachment removed', 'SafetyAttachmentRemovedResponse'), ...errorResponses() } } },
    '/safety-check-ins/attachments/{token}/{attachmentId}': { parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string', minLength: 40 } }, { name: 'attachmentId', in: 'path', required: true, schema: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }], get: { security: [], tags: ['Safety check-ins'], summary: 'Download a scheduled-instructions attachment with a current release link', operationId: 'downloadSafetyCheckInAttachment', responses: { '200': { description: 'Decrypted attachment returned as a download', headers: { 'Cache-Control': { schema: { type: 'string', example: 'no-store' } }, 'X-Content-Type-Options': { schema: { type: 'string', example: 'nosniff' } }, 'Content-Security-Policy': { schema: { type: 'string', example: "default-src 'none'; sandbox" } }, 'Content-Disposition': { description: 'Attachment download name, encoded using the filename* parameter.', schema: { type: 'string', example: "attachment; filename*=UTF-8''instructions.pdf" } } }, content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } }, 'image/png': { schema: { type: 'string', format: 'binary' } }, 'image/jpeg': { schema: { type: 'string', format: 'binary' } } } }, ...errorResponses() } } },
    '/safety-check-ins/contacts': { post: { tags: ['Safety check-ins'], summary: 'Add a contact and send an email confirmation link', description: 'Requires recent authentication. A schedule must already exist. The confirmation link expires after 24 hours; up to 10 contacts can be added.', operationId: 'addSafetyContact', requestBody: jsonBody({ $ref: '#/components/schemas/SafetyContactRequest' }), responses: { '201': response('Contact added and confirmation email queued', 'SafetyContactMutationResponse'), ...errorResponses() } } },
    '/safety-check-ins/contacts/{contactId}/resend': { parameters: [{ name: 'contactId', in: 'path', required: true, schema: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }], post: { tags: ['Safety check-ins'], summary: 'Send a new contact confirmation link', description: 'Requires recent authentication.', operationId: 'resendSafetyContactConfirmation', responses: { '200': response('Confirmation email queued', 'SafetyContactMutationResponse'), ...errorResponses() } } },
    '/safety-check-ins/contacts/confirm': { post: { security: [], tags: ['Safety check-ins'], summary: 'Confirm a trusted contact email', description: 'Consumes a single-use confirmation token that expires after 24 hours. Confirming the first contact activates the saved schedule.', operationId: 'confirmSafetyContact', requestBody: jsonBody({ $ref: '#/components/schemas/SafetyContactConfirmationRequest' }), responses: { '200': response('Contact confirmed', 'SafetyContactConfirmationResponse'), ...errorResponses() } } },
    '/safety-check-ins/contacts/{contactId}': { parameters: [{ name: 'contactId', in: 'path', required: true, schema: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }], delete: { tags: ['Safety check-ins'], summary: 'Remove a trusted contact', description: 'Requires recent authentication.', operationId: 'removeSafetyContact', responses: { '200': response('Contact removed', 'SafetyCheckInResponse'), ...errorResponses() } } },
    '/safety-check-ins/check-in': { post: { tags: ['Safety check-ins'], summary: 'Mark the current check-in as OK', operationId: 'markSafetyCheckInOk', responses: { '200': response('Check-in recorded', 'SafetyCheckInResponse'), ...errorResponses() } } },
    '/safety-check-ins/snooze': { post: { tags: ['Safety check-ins'], summary: 'Snooze the next check-in', operationId: 'snoozeSafetyCheckIn', requestBody: jsonBody({ $ref: '#/components/schemas/SafetySnoozeRequest' }), responses: { '200': response('Check-in snoozed', 'SafetyCheckInResponse'), ...errorResponses() } } },
    '/safety-check-ins/pause': { post: { tags: ['Safety check-ins'], summary: 'Pause check-ins, optionally until a return date', operationId: 'pauseSafetyCheckIn', requestBody: jsonBody({ $ref: '#/components/schemas/SafetyPauseRequest' }), responses: { '200': response('Check-ins paused', 'SafetyCheckInResponse'), ...errorResponses() } } },
    '/safety-check-ins/resume': { post: { tags: ['Safety check-ins'], summary: 'Resume paused check-ins', operationId: 'resumeSafetyCheckIn', responses: { '200': response('Check-ins resumed', 'SafetyCheckInResponse'), ...errorResponses() } } },
    '/safety-check-ins/redeem/{token}': { parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string', minLength: 40 } }], post: { security: [], tags: ['Safety check-ins'], summary: 'Open instructions with a current time-limited contact link', description: 'A contact receives a link only after the schedule enters release. Each link expires 72 hours after release; anyone who has a current link can use it to view the instructions and attachments.', operationId: 'redeemSafetyRelease', responses: { '200': response('Instructions returned', 'SafetyReleaseResponse'), ...errorResponses() } } },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'refreshToken', description: 'HttpOnly, Secure in production, SameSite=Strict refresh-token cookie. The browser sends it automatically; clients cannot read it from JavaScript.' },
      googleLoginExchange: { type: 'apiKey', in: 'cookie', name: 'googleLoginExchange', description: 'Short-lived HttpOnly browser-binding cookie required to exchange a one-time Google login code.' },
      metricsToken: { type: 'http', scheme: 'bearer', description: 'Production metrics access token from METRICS_TOKEN. Outside production, authentication is disabled when METRICS_TOKEN is unset.' },
      mfaReauth: { type: 'apiKey', in: 'cookie', name: 'mfaReauthToken', description: 'Short-lived HttpOnly grant set after successful Google MFA reauthentication.' },
    },
    schemas: {
      Error: { type: 'object', required: ['error'], properties: { error: { type: 'object', required: ['code', 'message', 'requestId'], properties: { code: { type: 'string' }, message: { type: 'string' }, requestId: { type: 'string' } } } } },
      InstructionDeletionResult: { type: 'object', required: ['message', 'deleted'], properties: { message: { type: 'string' }, deleted: { type: 'boolean', description: 'False when the instruction had already been deleted.' } } },
      InstructionDeletionResponse: { type: 'object', required: ['message', 'deletedHandoffs', 'deletedScheduledInstructions'], properties: { message: { type: 'string' }, deletedHandoffs: { type: 'integer', minimum: 0 }, deletedScheduledInstructions: { type: 'boolean' } } },
      DeleteMatchingInstructionsRequest: { type: 'object', required: ['handoffIds', 'scheduledInstructionId'], additionalProperties: false, description: 'Provide all handoff IDs matching the current search and filters, across every page, plus the scheduled instruction ID if it matches. At least one target is required. Duplicate handoff IDs are accepted and deduplicated by the API.', properties: { handoffIds: { type: 'array', items: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }, scheduledInstructionId: { type: ['string', 'null'], pattern: '^[A-Fa-f0-9]{24}$' } }, anyOf: [{ properties: { handoffIds: { minItems: 1 } } }, { properties: { scheduledInstructionId: { type: 'string' } } }] },
      Handoff: { type: 'object', required: ['id', 'title', 'recipientEmails', 'maxOpenCount', 'openedRecipients', 'expiresAt', 'status', 'viewedAt', 'viewedRecipientIndex', 'recipientTrackingEnabled', 'sharedAt', 'revokedAt', 'sectionIds', 'sectionCount', 'attachmentCount', 'createdAt', 'updatedAt'], properties: { id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' }, title: { type: 'string' }, sectionIds: { type: 'array', maxItems: 12, description: 'Opaque UUIDs used to upload files to a draft section. Section contents and labels are never returned to the owner API.', items: { type: 'string', format: 'uuid' } }, sectionCount: { type: 'integer', minimum: 0, maximum: 12 }, attachmentCount: { type: 'integer', minimum: 0, maximum: 5 }, recipientEmails: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'string', format: 'email', maxLength: 254 } }, maxOpenCount: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum number of distinct recipient links that can reveal the handoff. For structured packets, this is the number of recipients who can reveal their assigned sections.' }, openedRecipients: { type: 'array', maxItems: 50, items: { type: 'object', required: ['recipientIndex', 'openedAt'], properties: { recipientIndex: { type: ['integer', 'null'], minimum: 0, maximum: 49 }, openedAt: { type: 'string', format: 'date-time' } } } }, expiresAt: { type: 'string', format: 'date-time' }, status: { type: 'string', enum: ['draft', 'active', 'viewed', 'revoked', 'expired'] }, viewedAt: { type: ['string', 'null'], format: 'date-time', description: 'Time the first recipient link was opened.' }, viewedRecipientIndex: { type: ['integer', 'null'], minimum: 0, maximum: 49, description: 'Legacy index of the first recipient link used.' }, recipientTrackingEnabled: { type: 'boolean', description: 'Whether each recipient has an individually trackable opening link.' }, sharedAt: { type: ['string', 'null'], format: 'date-time' }, revokedAt: { type: ['string', 'null'], format: 'date-time' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' } } },
      PacketSectionInput: { type: 'object', required: ['category', 'title', 'content', 'recipientEmails'], additionalProperties: false, properties: { category: { type: 'string', enum: ['medications', 'allergies', 'pet-care', 'home-access', 'contacts', 'care-notes', 'other'] }, title: { type: 'string', minLength: 1, maxLength: 80 }, content: { type: 'string', minLength: 1, maxLength: 5000, writeOnly: true }, recipientEmails: { type: 'array', minItems: 1, maxItems: 50, description: 'Each address must also appear in the handoff-level recipient list.', items: { type: 'string', format: 'email', maxLength: 254 } } } },
      CreateHandoffRequest: { type: 'object', required: ['title', 'expiresAt'], additionalProperties: false, properties: { title: { type: 'string', minLength: 1, maxLength: 120 }, instructions: { type: 'string', minLength: 1, maxLength: 20000, writeOnly: true, description: 'Legacy shared instructions.' }, sections: { type: 'array', minItems: 1, maxItems: 12, items: { $ref: '#/components/schemas/PacketSectionInput' } }, recipientEmails: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'string', format: 'email', maxLength: 254 } }, recipientEmail: { type: 'string', format: 'email', maxLength: 254, description: 'Single-recipient form supported by the API.' }, maxOpenCount: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum number of distinct recipient links that can reveal the handoff; cannot exceed the number of recipients. Defaults to one for shared instructions or all recipients for a structured packet.' }, expiresAt: { type: 'string', format: 'date-time', description: 'Must be in the future and no more than 30 days ahead.' } }, allOf: [{ oneOf: [{ required: ['instructions'], not: { required: ['sections'] } }, { required: ['sections'], not: { required: ['instructions'] } }] }, { oneOf: [{ required: ['recipientEmails'], not: { required: ['recipientEmail'] } }, { required: ['recipientEmail'], not: { required: ['recipientEmails'] } }] }] },
      UpdateHandoffRequest: { type: 'object', minProperties: 1, additionalProperties: false, properties: { title: { type: 'string', minLength: 1, maxLength: 120 }, instructions: { type: 'string', minLength: 1, maxLength: 20000, writeOnly: true }, sections: { type: 'array', minItems: 1, maxItems: 12, items: { $ref: '#/components/schemas/PacketSectionInput' }, description: 'Replaces all sealed sections and their attachments.' }, recipientEmails: { type: 'array', minItems: 1, maxItems: 50, items: { type: 'string', format: 'email', maxLength: 254 } }, recipientEmail: { type: 'string', format: 'email', maxLength: 254, description: 'Single-recipient form supported by the API.' }, maxOpenCount: { type: 'integer', minimum: 1, maximum: 50, description: 'Maximum number of distinct recipient links that can reveal the handoff. For structured packets, each link reveals only sections assigned to that recipient.' }, expiresAt: { type: 'string', format: 'date-time', description: 'Must be in the future and no more than 30 days ahead.' } }, allOf: [{ not: { required: ['recipientEmails', 'recipientEmail'] } }, { not: { required: ['instructions', 'sections'] } }] },
      HandoffResponse: { type: 'object', required: ['message', 'handoff'], properties: { message: { type: 'string' }, handoff: { $ref: '#/components/schemas/Handoff' } } },
      PublicUser: { type: 'object', required: ['id', 'email', 'name', 'profilePictureVersion'], properties: { id: { type: 'string' }, email: { type: 'string', format: 'email' }, name: { type: ['string', 'null'], maxLength: 80 }, profilePictureVersion: { type: ['string', 'null'], description: 'Changes when the profile picture is replaced; null when no picture is set.' } } },
      CurrentUserResponse: { type: 'object', required: ['user'], properties: { user: { $ref: '#/components/schemas/PublicUser' } } },
      ProfileUpdateRequest: { type: 'object', required: ['name'], additionalProperties: false, properties: { name: { type: 'string', maxLength: 80, description: 'An empty string clears the display name.' } } },
      ProfileResponse: { type: 'object', required: ['user'], properties: { user: { $ref: '#/components/schemas/PublicUser' } } },
      EmailChangeRequest: { type: 'object', required: ['newEmail'], additionalProperties: false, properties: { newEmail: { type: 'string', format: 'email', maxLength: 254 } } },
      EmailChangeConfirmRequest: { type: 'object', required: ['token'], additionalProperties: false, properties: { token: { type: 'string', minLength: 1, maxLength: 256, writeOnly: true } } },
      EmailChangeStatusResponse: { type: 'object', required: ['pendingEmail', 'expiresAt'], properties: { pendingEmail: { type: ['string', 'null'], format: 'email' }, expiresAt: { type: ['string', 'null'], format: 'date-time' } } },
      EmailChangeRequestResponse: { type: 'object', required: ['message', 'pendingEmail', 'expiresAt'], properties: { message: { type: 'string' }, pendingEmail: { type: 'string', format: 'email' }, expiresAt: { type: 'string', format: 'date-time' } } },
      EmailChangeConfirmationResponse: { type: 'object', required: ['message', 'userId'], properties: { message: { type: 'string' }, userId: { type: 'string', pattern: '^[a-f0-9]{24}$', description: 'Identifies whether the current browser session belongs to the account whose sessions were revoked.' } } },
      TokenResponse: { type: 'object', required: ['accessToken'], properties: { accessToken: { type: 'string' } } },
      RegisterRequest: { type: 'object', required: ['email', 'password'], additionalProperties: false, properties: { name: { type: 'string', minLength: 1, maxLength: 80, description: 'Optional display name. Trimmed but otherwise preserved by the API.' }, email: { type: 'string', format: 'email', maxLength: 254 }, password: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' } } },
      VerifyEmailRequest: { type: 'object', required: ['token'], additionalProperties: false, properties: { token: { type: 'string', minLength: 1, maxLength: 256, writeOnly: true } } },
      LoginRequest: { type: 'object', required: ['email', 'password'], additionalProperties: false, properties: { email: { type: 'string', format: 'email', maxLength: 254 }, password: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' } } },
      GoogleLoginExchangeRequest: { type: 'object', required: ['code'], additionalProperties: false, properties: { code: { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$', writeOnly: true } } },
      PasswordResetRequest: { type: 'object', required: ['email'], additionalProperties: false, properties: { email: { type: 'string', format: 'email', maxLength: 254 } } },
      ResetPasswordRequest: { type: 'object', required: ['token', 'newPassword'], additionalProperties: false, properties: { token: { type: 'string', minLength: 1, maxLength: 256 }, newPassword: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' } } },
      ChangePasswordRequest: { type: 'object', required: ['currentPassword', 'newPassword'], additionalProperties: false, properties: { currentPassword: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' }, newPassword: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' } } },
      CurrentPasswordRequest: { type: 'object', required: ['currentPassword'], additionalProperties: false, properties: { currentPassword: { type: 'string', format: 'password', minLength: 6, description: 'Maximum 72 UTF-8 bytes because bcrypt is used.' } } },
      DisableMfaRequest: { type: 'object', required: ['code'], additionalProperties: false, properties: { currentPassword: { type: 'string', format: 'password', minLength: 6, description: 'Required when the current session used password authentication; maximum 72 UTF-8 bytes.' }, code: { type: 'string', pattern: '^\\d{6}$' } } },
      MfaCodeRequest: { type: 'object', required: ['code'], additionalProperties: false, properties: { code: { type: 'string', pattern: '^\\d{6}$' } } },
      MfaVerifyRequest: { type: 'object', required: ['challenge'], additionalProperties: false, properties: { challenge: { type: 'string', minLength: 1, maxLength: 256 }, code: { type: 'string', pattern: '^\\d{6}$' }, recoveryCode: { type: 'string', minLength: 1, maxLength: 128 } }, oneOf: [{ required: ['code'], not: { required: ['recoveryCode'] } }, { required: ['recoveryCode'], not: { required: ['code'] } }] },
      RecoveryCodesRequest: { type: 'object', additionalProperties: false, properties: { code: { type: 'string', pattern: '^\\d{6}$' }, recoveryCode: { type: 'string', minLength: 1, maxLength: 128 } }, oneOf: [{ required: ['code'], not: { required: ['recoveryCode'] } }, { required: ['recoveryCode'], not: { required: ['code'] } }] },
      LoginResponse: { oneOf: [{ $ref: '#/components/schemas/LoginSuccessResponse' }, { $ref: '#/components/schemas/MfaChallengeResponse' }] },
      LoginSuccessResponse: { type: 'object', required: ['message', 'accessToken', 'user'], properties: { message: { type: 'string' }, accessToken: { type: 'string' }, user: { $ref: '#/components/schemas/PublicUser' } } },
      MfaChallengeResponse: { type: 'object', required: ['message', 'mfaRequired', 'challenge'], properties: { message: { type: 'string' }, mfaRequired: { const: true }, challenge: { type: 'string' } } },
      UserResponse: { type: 'object', required: ['message', 'user'], properties: { message: { type: 'string' }, user: { $ref: '#/components/schemas/PublicUser' } } },
      MessageResponse: { type: 'object', required: ['message'], properties: { message: { type: 'string' } } },
      QrCodeResponse: { type: 'object', required: ['qrCode'], properties: { qrCode: { type: 'string', description: 'Data URL for the authenticator QR code.' }, expiresInSeconds: { type: 'integer', minimum: 1 } } },
      RecoveryCodesResponse: { type: 'object', required: ['message', 'recoveryCodes'], properties: { message: { type: 'string' }, recoveryCodes: { type: 'array', items: { type: 'string' } } } },
      SingleHandoffResponse: { type: 'object', required: ['handoff'], properties: { handoff: { $ref: '#/components/schemas/Handoff' } } },
      DeliveryResponse: { type: 'object', required: ['delivery'], properties: { delivery: { oneOf: [{ type: 'object', required: ['status'], properties: { status: { const: 'not-shared' } } }, { type: 'object', required: ['recipients'], properties: { recipients: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/RecipientDelivery' } } } }] } } },
      RecipientDelivery: { type: 'object', required: ['recipientEmail', 'recipientIndex', 'status'], properties: { recipientEmail: { type: 'string', format: 'email' }, recipientIndex: { type: 'integer', minimum: 0, maximum: 49 }, status: { type: 'string', enum: ['pending', 'processing', 'sent', 'failed'] }, attempts: { type: 'integer' }, nextAttemptAt: { type: ['string', 'null'], format: 'date-time' }, sentAt: { type: ['string', 'null'], format: 'date-time' }, completedAt: { type: ['string', 'null'], format: 'date-time' }, lastError: { type: ['string', 'null'] }, providerMessageId: { type: ['string', 'null'] } } },
      RedeemedPacketSection: { type: 'object', required: ['category', 'title', 'content', 'sectionId'], properties: { category: { type: 'string', enum: ['medications', 'allergies', 'pet-care', 'home-access', 'contacts', 'care-notes', 'other'] }, title: { type: 'string' }, content: { type: 'string' }, sectionId: { type: 'string', format: 'uuid' } } },
      RedeemedPacketAttachment: { type: 'object', required: ['id', 'name', 'contentType', 'size', 'downloadToken', 'sectionId'], properties: { id: { type: 'string' }, name: { type: 'string' }, contentType: { type: 'string', enum: ['application/pdf', 'image/png', 'image/jpeg'] }, size: { type: 'integer', minimum: 1, maximum: 5242880 }, downloadToken: { type: 'string', minLength: 40, description: 'Recipient-scoped bearer token expiring with the handoff.' }, sectionId: { type: 'string', format: 'uuid' } } },
      RedeemedHandoff: { type: 'object', required: ['message', 'handoff'], properties: { message: { type: 'string' }, handoff: { type: 'object', required: ['title', 'instructions', 'sections', 'attachments', 'expiresAt', 'viewedAt'], properties: { title: { type: 'string' }, instructions: { type: 'string', description: 'Set for a legacy shared-text handoff; empty for a structured packet.' }, sections: { type: 'array', items: { $ref: '#/components/schemas/RedeemedPacketSection' } }, attachments: { type: 'array', items: { $ref: '#/components/schemas/RedeemedPacketAttachment' } }, expiresAt: { type: 'string', format: 'date-time' }, viewedAt: { type: 'string', format: 'date-time' } } } } },
      SafetyCheckInConfig: { type: 'object', required: ['cadence', 'checkInTime', 'timeZone', 'gracePeriodHours', 'reminderIntervalHours', 'instructionsTitle', 'instructions'], additionalProperties: false, properties: { cadence: { type: 'string', enum: ['daily', 'weekly'] }, dayOfWeek: { type: ['integer', 'null'], minimum: 0, maximum: 6, description: 'Required as an integer for weekly schedules; Sunday is 0. Optional or null for daily schedules.' }, checkInTime: { type: 'string', pattern: '^(?:[01]\\d|2[0-3]):[0-5]\\d$' }, timeZone: { type: 'string', minLength: 1, maxLength: 64, description: 'IANA time zone, for example Africa/Addis_Ababa.' }, gracePeriodHours: { type: 'integer', minimum: 1, maximum: 168 }, reminderIntervalHours: { type: 'integer', minimum: 1, maximum: 24 }, instructionsTitle: { type: 'string', minLength: 1, maxLength: 120 }, instructions: { type: 'string', minLength: 1, maxLength: 20000, writeOnly: true } }, allOf: [{ if: { properties: { cadence: { const: 'weekly' } }, required: ['cadence'] }, then: { required: ['dayOfWeek'], properties: { dayOfWeek: { type: 'integer', minimum: 0, maximum: 6 } } } }] },
      HealthResponse: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['ok', 'ready', 'not-ready'] } } },
      MetricsResponse: { oneOf: [{ type: 'object', required: ['available'], properties: { available: { const: false } } }, { type: 'object', required: ['available', 'requests', 'errors', 'outbox'], properties: { available: { const: true }, requests: { type: 'object', additionalProperties: { type: 'string' } }, errors: { type: 'object', additionalProperties: { type: 'string' } }, outbox: { type: 'object', additionalProperties: { type: 'string' } } } }] },
      SafetyCheckInResponse: {
        type: 'object', required: ['checkIn'], properties: {
          checkIn: { type: ['object', 'null'], required: ['id', 'cadence', 'dayOfWeek', 'checkInTime', 'timeZone', 'gracePeriodHours', 'reminderIntervalHours', 'instructionsTitle', 'instructions', 'attachmentCount', 'attachmentBytes', 'attachments', 'contacts', 'status', 'nextCheckInAt', 'graceEndsAt', 'nextReminderAt', 'reminderCount', 'lastCheckedInAt', 'pausedAt', 'resumeAt', 'releasedAt', 'releaseLinksExpireAt', 'createdAt', 'updatedAt'], properties: {
            id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' }, cadence: { type: 'string', enum: ['daily', 'weekly'] },
            dayOfWeek: { type: ['integer', 'null'], minimum: 0, maximum: 6 }, checkInTime: { type: 'string', pattern: '^(?:[01]\\d|2[0-3]):[0-5]\\d$' }, timeZone: { type: 'string', minLength: 1, maxLength: 64 },
            gracePeriodHours: { type: 'integer', minimum: 1, maximum: 168 }, reminderIntervalHours: { type: 'integer', minimum: 1, maximum: 24 },
            instructionsTitle: { type: 'string', minLength: 1, maxLength: 120 }, instructions: { type: 'string', minLength: 1, maxLength: 20000 },
            attachmentCount: { type: 'integer', minimum: 0, maximum: 5 }, attachmentBytes: { type: 'integer', minimum: 0, maximum: 20971520 },
            attachments: { type: 'array', maxItems: 5, items: { $ref: '#/components/schemas/SafetyAttachment' } },
            contacts: { type: 'array', maxItems: 10, items: { type: 'object', required: ['id', 'email', 'confirmedAt', 'createdAt'], properties: {
              id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' }, email: { type: 'string', format: 'email', maxLength: 254 },
              confirmedAt: { type: ['string', 'null'], format: 'date-time' }, createdAt: { type: 'string', format: 'date-time' },
            } } },
            status: { type: 'string', enum: ['setup', 'active', 'grace', 'released', 'paused'] },
            nextCheckInAt: { type: ['string', 'null'], format: 'date-time' }, graceEndsAt: { type: ['string', 'null'], format: 'date-time' },
            nextReminderAt: { type: ['string', 'null'], format: 'date-time' }, reminderCount: { type: 'integer', minimum: 0 },
            lastCheckedInAt: { type: ['string', 'null'], format: 'date-time' }, pausedAt: { type: ['string', 'null'], format: 'date-time' },
            resumeAt: { type: ['string', 'null'], format: 'date-time' }, releasedAt: { type: ['string', 'null'], format: 'date-time' },
            releaseLinksExpireAt: { type: ['string', 'null'], format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
          } },
        },
      },
      SafetyAttachment: { type: 'object', required: ['id', 'name', 'contentType', 'size'], properties: { id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' }, name: { type: 'string', maxLength: 255 }, contentType: { type: 'string', enum: ['application/pdf', 'image/png', 'image/jpeg'] }, size: { type: 'integer', minimum: 1, maximum: 5242880 } } },
      SafetyAttachmentResponse: { type: 'object', required: ['attachment'], properties: { attachment: { type: 'object', required: ['id', 'size'], properties: { id: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' }, size: { type: 'integer', minimum: 1, maximum: 5242880 } } } } },
      AuthorizationUrlResponse: { type: 'object', required: ['url'], properties: { url: { type: 'string', format: 'uri' } } },
      SafetyAttachmentRemovedResponse: { type: 'object', required: ['removed'], properties: { removed: { type: 'boolean' } } },
      SafetyContactMutationResponse: { allOf: [{ $ref: '#/components/schemas/SafetyCheckInResponse' }, { type: 'object', required: ['message'], properties: { message: { type: 'string' } } }] },
      SafetyContactRequest: { type: 'object', required: ['email'], additionalProperties: false, properties: { email: { type: 'string', format: 'email', maxLength: 254 } } },
      SafetyContactConfirmationRequest: { type: 'object', required: ['token'], additionalProperties: false, properties: { token: { type: 'string', minLength: 40, maxLength: 256, writeOnly: true } } },
      SafetyContactConfirmationResponse: { type: 'object', required: ['confirmed'], properties: { confirmed: { type: 'boolean' } } },
      SafetySnoozeRequest: { type: 'object', required: ['hours'], additionalProperties: false, properties: { hours: { type: 'integer', minimum: 1, maximum: 72 } } },
      SafetyPauseRequest: { type: 'object', additionalProperties: false, properties: { resumeAt: { type: ['string', 'null'], format: 'date-time' } } },
      SafetyReleaseResponse: { type: 'object', required: ['handoff'], properties: { handoff: { type: 'object', required: ['ownerName', 'title', 'instructions', 'attachments', 'expiresAt'], properties: { ownerName: { type: ['string', 'null'] }, title: { type: 'string' }, instructions: { type: 'string' }, attachments: { type: 'array', items: { $ref: '#/components/schemas/SafetyAttachment' } }, expiresAt: { type: 'string', format: 'date-time' } } } } },
    },
    responses: {
      RateLimited: {
        description: 'The global or route-specific request limit was exceeded. Retry after the limit window resets. RateLimit and RateLimit-Policy use express-rate-limit draft-8 headers.',
        headers: {
          RateLimit: { description: 'Combined rate-limit status in draft-8 format.', schema: { type: 'string' } },
          'RateLimit-Policy': { description: 'Configured rate-limit policy in draft-8 format.', schema: { type: 'string' } },
        },
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      PayloadTooLarge: {
        description: 'The request exceeds an endpoint payload or image-processing limit. JSON bodies are limited to 300 KB and binary inputs to 5 MB; profile-picture processing can impose stricter pixel and output-size limits.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      ServiceUnavailable: {
        description: 'A required service is unavailable. The API depends on Redis for rate limiting and on MongoDB, Redis, and background workers for normal operation.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Error: {
        description: 'A request error using the standard error envelope; the HTTP status and error code depend on the operation and failure.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
};

function errorResponses() {
  return {
    '413': { $ref: '#/components/responses/PayloadTooLarge' },
    '429': { $ref: '#/components/responses/RateLimited' },
    '503': { $ref: '#/components/responses/ServiceUnavailable' },
    default: { $ref: '#/components/responses/Error' },
  };
}
function redirectResponse(description) { return { description, headers: { Location: { description: 'Absolute redirect destination.', schema: { type: 'string', format: 'uri' } } } }; }
function jsonBody(schema) { return { required: true, content: { 'application/json': { schema } } }; }
function response(description, schema) { return { description, content: { 'application/json': { schema: { $ref: `#/components/schemas/${schema}` } } } }; }
function pathId() { return { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[A-Fa-f0-9]{24}$' } }; }
function handoffAction(summary, operationId) { return { parameters: [pathId()], post: { tags: ['Handoffs'], summary, description: 'Requires recent authentication.', operationId, responses: { '200': response('Handoff returned', 'HandoffResponse'), ...errorResponses() } } }; }
function oauthCallbackParameters() { return [{ name: 'code', in: 'query', required: false, schema: { type: 'string', minLength: 1 }, description: 'Present on successful authorization.' }, { name: 'state', in: 'query', required: false, schema: { type: 'string', minLength: 1 }, description: 'Present on successful authorization and some provider error responses.' }, { name: 'error', in: 'query', required: false, schema: { type: 'string' }, description: 'Present when Google returns an authorization error instead of a code.' }]; }
function authPaths() {
  const post = (summary, operationId, requestSchema, responseSchema = 'MessageResponse', auth = false) => ({ tags: ['Authentication'], summary, operationId, ...(auth ? {} : { security: [] }), ...(requestSchema ? { requestBody: jsonBody({ $ref: `#/components/schemas/${requestSchema}` }) } : {}), responses: { '200': response('Request completed', responseSchema), ...errorResponses() } });
  return {
    '/auth/register': { post: { ...post('Register an account', 'register', 'RegisterRequest', 'UserResponse'), description: 'Creates an unverified account and queues an email verification message. A session is not created until the email is verified and the user logs in.', responses: { '201': response('Account created', 'UserResponse'), ...errorResponses() } } },
    '/auth/login': { post: { ...post('Authenticate with email and password', 'login', 'LoginRequest', 'LoginResponse'), description: 'Email verification is required. If MFA is enabled, the response contains a challenge and no refresh cookie is set; otherwise the API sets an HttpOnly refreshToken cookie and returns a 15-minute access token.' } },
    '/auth/refresh': { post: { ...post('Refresh the access token from the HttpOnly cookie', 'refresh', null, 'TokenResponse'), security: [{ cookieAuth: [] }], description: 'Requires the refreshToken HttpOnly cookie scoped to /api/v1/auth. The response rotates the cookie and returns a new 15-minute access token.' } },
    '/auth/logout': { post: { ...post('Log out the current session', 'logout', null, 'MessageResponse', true), security: [{ cookieAuth: [] }], description: 'Requires the refreshToken HttpOnly cookie. The response clears it.' } },
    '/auth/logout-all': { post: { ...post('Log out all sessions', 'logoutAll', null, 'MessageResponse', true), description: 'Revokes all refresh sessions, invalidates issued access tokens, and clears the current refresh cookie.' } },
    '/auth/me': { get: { tags: ['Authentication'], summary: 'Get the current user', operationId: 'getCurrentUser', responses: { '200': response('User returned', 'CurrentUserResponse'), ...errorResponses() } } },
    '/auth/profile': { patch: { ...post('Update the display name', 'updateProfile', 'ProfileUpdateRequest', 'ProfileResponse', true), description: 'Updates the account display name. An empty name clears it.' } },
    '/auth/profile-picture': {
      post: {
        tags: ['Authentication'], summary: 'Upload a profile picture', operationId: 'uploadProfilePicture',
        requestBody: { required: true, description: 'JPEG, PNG, or WebP image up to 5 MB. The API rotates and crops it to a 512 × 512 WebP image.', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } }, 'image/png': { schema: { type: 'string', format: 'binary' } }, 'image/webp': { schema: { type: 'string', format: 'binary' } } } },
        responses: { '200': response('Profile picture updated', 'ProfileResponse'), ...errorResponses() },
      },
      get: {
        tags: ['Authentication'], summary: 'Get the current user profile picture', operationId: 'getProfilePicture',
        responses: { '200': { description: 'A normalized WebP profile picture', headers: { 'Cache-Control': { schema: { type: 'string', example: 'private, no-store' } }, 'X-Content-Type-Options': { schema: { type: 'string', example: 'nosniff' } }, 'Content-Security-Policy': { schema: { type: 'string', example: "default-src 'none'; sandbox" } } }, content: { 'image/webp': { schema: { type: 'string', format: 'binary' } } } }, ...errorResponses() },
      },
      delete: {
        tags: ['Authentication'], summary: 'Remove the profile picture', operationId: 'removeProfilePicture',
        responses: { '200': response('Profile picture removed', 'ProfileResponse'), ...errorResponses() },
      },
    },
    '/auth/email-change': {
      get: { tags: ['Authentication'], summary: 'Get the pending email change', operationId: 'getPendingEmailChange', responses: { '200': response('Pending change returned', 'EmailChangeStatusResponse'), ...errorResponses() } },
      post: { ...post('Request an email address change', 'requestEmailChange', 'EmailChangeRequest', 'EmailChangeRequestResponse', true), description: 'Requires recent authentication. The current email remains active until the new address is explicitly confirmed. Confirmation expires after 30 minutes.' , responses: { '202': response('Confirmation queued', 'EmailChangeRequestResponse'), ...errorResponses() } },
      delete: { tags: ['Authentication'], summary: 'Cancel a pending email change', operationId: 'cancelEmailChange', responses: { '200': response('Pending change canceled', 'MessageResponse'), ...errorResponses() } },
    },
    '/auth/email-change/confirm': { post: { ...post('Confirm a new email address', 'confirmEmailChange', 'EmailChangeConfirmRequest'), security: [], description: 'Consumes a single-use, expiring token. On success, updates the RelayVault email, preserves any linked Google identity, and revokes active sessions.', responses: { '200': response('Email address changed', 'EmailChangeConfirmationResponse'), ...errorResponses() } } },
    '/auth/forgot-password': { post: { ...post('Request a password reset', 'forgotPassword', 'PasswordResetRequest'), description: 'The successful response is generic so it does not disclose whether the account exists. A reset link, when sent, expires after 15 minutes.' } },
    '/auth/reset-password': { post: { ...post('Reset a password', 'resetPassword', 'ResetPasswordRequest'), description: 'Consumes a single-use reset token that expires after 15 minutes. On success, active sessions for the account are revoked.' } },
    '/auth/change-password': { patch: post('Change the current password', 'changePassword', 'ChangePasswordRequest', 'MessageResponse', true) },
    '/auth/verify-email': { post: { ...post('Verify an email address', 'verifyEmail', 'VerifyEmailRequest'), security: [], description: 'The frontend link opens a confirmation screen; email verification is applied only after the user explicitly submits this request.' } },
    '/auth/resend-verification': { post: { ...post('Resend email verification', 'resendVerification', 'PasswordResetRequest'), description: 'The successful response is generic whether the address is unknown, already verified, or has a verification email queued.' } },
    '/auth/google': {
      get: { security: [], tags: ['Authentication'], summary: 'Start Google OAuth', operationId: 'googleLogin', description: 'Sets short-lived, HttpOnly googleState and googleVerifier cookies, then redirects to Google. The browser must preserve these cookies for the callback.', responses: { '302': redirectResponse('Redirect to Google authorization URL'), ...errorResponses() } },
    },
    '/auth/google/callback': {
      get: { security: [], tags: ['Authentication'], summary: 'Complete Google OAuth', operationId: 'googleCallback', description: 'This browser callback requires the state and PKCE verifier cookies set by /auth/google on successful authorization. It redirects to the frontend with a short-lived, one-time code bound to a separate HttpOnly cookie. Provider errors also redirect with a safe error status.', parameters: oauthCallbackParameters(), responses: { '302': redirectResponse('Redirect to the frontend sign-in completion page'), ...errorResponses() } },
    },
    '/auth/google/exchange': { post: { security: [{ googleLoginExchange: [] }], tags: ['Authentication'], summary: 'Exchange a one-time Google login code', operationId: 'exchangeGoogleLogin', description: 'Consumes a 2-minute, single-use code and its HttpOnly browser-binding cookie, then clears that cookie. If MFA is enabled, returns a short-lived challenge without creating a session; otherwise sets an HttpOnly refreshToken cookie and returns the short-lived access token.', requestBody: jsonBody({ $ref: '#/components/schemas/GoogleLoginExchangeRequest' }), responses: { '200': response('Google login completed', 'LoginResponse'), ...errorResponses() } } },
    '/auth/google/link': { post: { tags: ['Authentication'], summary: 'Start linking Google', operationId: 'googleLinkStart', description: 'Requires the bearer access token and returns a short-lived authorization URL for a same-tab redirect.', responses: { '200': response('Authorization URL returned', 'AuthorizationUrlResponse'), ...errorResponses() } } },
    '/auth/google/link/callback': { get: { security: [], tags: ['Authentication'], summary: 'Complete linking Google', operationId: 'googleLinkCallback', description: 'Consumes the code and state query parameters, then redirects to the frontend account page with a safe result status.', parameters: oauthCallbackParameters(), responses: { '302': redirectResponse('Redirect to the frontend account page'), ...errorResponses() } } },
    '/auth/mfa/setup/password': { post: { ...post('Start MFA setup with password', 'startMfaSetupWithPassword', 'CurrentPasswordRequest', 'QrCodeResponse', true), description: 'Requires recent authentication and the current password.' } },
    '/auth/mfa/setup/google': { post: { security: [{ bearerAuth: [], mfaReauth: [] }], tags: ['Authentication'], summary: 'Start MFA setup with Google reauthentication', operationId: 'startMfaSetupWithGoogle', description: 'Requires a bearer-authenticated session, recent authentication, and the short-lived HttpOnly mfaReauthToken cookie set by the Google reauthentication callback.', responses: { '200': response('Authenticator setup started', 'QrCodeResponse'), ...errorResponses() } } },
    '/auth/mfa/confirm': { post: { ...post('Confirm MFA setup', 'confirmMfaSetup', 'MfaCodeRequest', 'RecoveryCodesResponse', true), description: 'Requires recent authentication and the current authenticator code.' } },
    '/auth/mfa/verify': { post: { ...post('Verify an MFA challenge', 'verifyMfa', 'MfaVerifyRequest', 'LoginSuccessResponse'), description: 'Accepts either a six-digit authenticator code or one unused recovery code. On success, sets an HttpOnly refreshToken cookie and returns a 15-minute access token.' } },
    '/auth/mfa/replace/start': { post: { ...post('Start MFA replacement', 'startMfaReplacement', 'MfaCodeRequest', 'QrCodeResponse', true), description: 'Requires recent authentication and the current authenticator code.' } },
    '/auth/mfa/replace/confirm': { post: { ...post('Confirm MFA replacement', 'confirmMfaReplacement', 'MfaCodeRequest', 'MessageResponse', true), description: 'Requires recent authentication and a code from the replacement authenticator.' } },
    '/auth/mfa/disable': { post: { ...post('Disable MFA', 'disableMfa', 'DisableMfaRequest', 'MessageResponse', true), description: 'Requires recent authentication. Password sessions also need the current password; Google sessions need only the authenticator code.' } },
    '/auth/mfa/recovery-codes/regenerate': { post: { ...post('Regenerate recovery codes', 'regenerateRecoveryCodes', 'RecoveryCodesRequest', 'RecoveryCodesResponse', true), description: 'Requires recent authentication and either a current authenticator code or an unused recovery code. Replaces the existing set and returns the new codes once.' } },
    '/auth/google/mfa-reauth': { post: { tags: ['Authentication'], summary: 'Start Google MFA reauthentication', operationId: 'startGoogleMfaReauth', description: 'Requires a recent bearer-authenticated session, sets a short-lived state cookie, and returns the Google authorization URL.', responses: { '200': response('Authorization URL returned', 'AuthorizationUrlResponse'), ...errorResponses() } } },
    '/auth/google/mfa-reauth/callback': { get: { security: [], tags: ['Authentication'], summary: 'Complete Google MFA reauthentication', operationId: 'completeGoogleMfaReauth', description: 'This browser callback requires the googleMfaReauthState cookie on successful authorization. On success, it sets a short-lived HttpOnly reauthentication grant and redirects to the account page to continue authenticator setup. Provider errors may redirect without the state cookie.', parameters: oauthCallbackParameters(), responses: { '302': redirectResponse('Redirect to the account page'), ...errorResponses() } } },
  };
}

export default openapi;
