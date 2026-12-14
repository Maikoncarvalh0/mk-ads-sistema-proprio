// Gerado a partir de base44/entities — mapa entidade → tabela e colunas do Postgres
export const SCHEMA = {
  "AppSettings": {
    "table": "app_settings",
    "columns": {
      "key": "text",
      "value": "text"
    }
  },
  "Client": {
    "table": "clients",
    "columns": {
      "name": "text",
      "email": "text",
      "phone": "text",
      "company": "text",
      "industry": "text",
      "status": "text",
      "address": "text",
      "notes": "text",
      "monthly_budget": "numeric",
      "contract_start_date": "date",
      "contract_end_date": "date",
      "payment_day": "numeric",
      "drive_url": "text",
      "connected_accounts": "jsonb"
    }
  },
  "ClientPackageSubscription": {
    "table": "client_package_subscriptions",
    "columns": {
      "client_id": "text",
      "package_id": "text",
      "start_date": "date",
      "status": "text",
      "remaining_services": "jsonb"
    }
  },
  "Event": {
    "table": "events",
    "columns": {
      "title": "text",
      "description": "text",
      "event_type": "text",
      "start_date": "timestamptz",
      "end_date": "timestamptz",
      "all_day": "boolean",
      "client_id": "text",
      "location": "text",
      "participants": "jsonb",
      "color": "text",
      "reminder_minutes": "numeric",
      "google_calendar_id": "text",
      "status": "text",
      "audio_notes": "jsonb",
      "is_recurring": "boolean",
      "recurrence_pattern": "text",
      "recurrence_end_date": "date",
      "parent_event_id": "text"
    }
  },
  "FinancialCategory": {
    "table": "financial_categories",
    "columns": {
      "name": "text",
      "type": "text"
    }
  },
  "FinancialTransaction": {
    "table": "financial_transactions",
    "columns": {
      "description": "text",
      "amount": "numeric",
      "type": "text",
      "category_id": "text",
      "transaction_date": "date",
      "due_date": "date",
      "status": "text",
      "payment_method": "text",
      "client_id": "text",
      "notes": "text"
    }
  },
  "MeetingReport": {
    "table": "meeting_reports",
    "columns": {
      "client_id": "text",
      "project_id": "text",
      "meeting_date": "date",
      "title": "text",
      "raw_notes": "text",
      "action_plan": "jsonb",
      "summary": "text",
      "participants": "jsonb"
    }
  },
  "MindMap": {
    "table": "mind_maps",
    "columns": {
      "title": "text",
      "description": "text",
      "nodes": "jsonb",
      "thumbnail": "text"
    }
  },
  "MonthlySchedule": {
    "table": "monthly_schedules",
    "columns": {
      "client_id": "text",
      "month_reference": "text",
      "schedule_config": "jsonb",
      "daily_content": "jsonb",
      "notes": "text",
      "is_locked": "boolean"
    }
  },
  "Note": {
    "table": "notes",
    "columns": {
      "title": "text",
      "content": "text"
    }
  },
  "Notification": {
    "table": "notifications",
    "columns": {
      "user_email": "text",
      "title": "text",
      "description": "text",
      "is_read": "boolean",
      "link_to": "text"
    }
  },
  "Project": {
    "table": "projects",
    "columns": {
      "name": "text",
      "client_id": "text",
      "description": "text",
      "status": "text",
      "color": "text"
    }
  },
  "ProjectTask": {
    "table": "project_tasks",
    "columns": {
      "title": "text",
      "description": "text",
      "project_id": "text",
      "client_id": "text",
      "status": "text",
      "priority": "text",
      "assigned_to": "text",
      "due_date": "date",
      "completed_date": "date",
      "source": "text",
      "meeting_report_id": "text"
    }
  },
  "ServicePackage": {
    "table": "service_packages",
    "columns": {
      "name": "text",
      "description": "text",
      "price": "numeric",
      "included_services": "jsonb"
    }
  },
  "ServicePrice": {
    "table": "service_prices",
    "columns": {
      "service_key": "text",
      "service_name": "text",
      "base_price": "numeric",
      "unit": "text",
      "description": "text"
    }
  },
  "SocialMediaPost": {
    "table": "social_media_posts",
    "columns": {
      "title": "text",
      "client_id": "text",
      "platform": "text",
      "post_type": "text",
      "caption": "text",
      "scheduled_date": "timestamptz",
      "status": "text",
      "checklist": "jsonb",
      "media_url": "text",
      "internal_notes": "text",
      "hashtags": "jsonb",
      "priority": "text"
    }
  },
  "Task": {
    "table": "tasks",
    "columns": {
      "title": "text",
      "description": "text",
      "status": "text",
      "priority": "text",
      "category": "text",
      "assigned_to": "text",
      "client_id": "text",
      "due_date": "date",
      "completion_date": "date",
      "package_service": "text",
      "tags": "jsonb",
      "create_social_post": "boolean",
      "social_post_details": "jsonb"
    }
  },
  "User": {
    "table": "profiles",
    "columns": {
      "full_name": "text",
      "email": "text",
      "role": "text",
      "avatar_url": "text"
    }
  }
};
