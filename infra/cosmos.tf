terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.100"
    }
  }
}

variable "resource_group_name" {
  description = "Resource group that holds the Cosmos DB (MongoDB API) account."
  type        = string
}

variable "primary_location" {
  description = "Primary Azure region for the Cosmos DB account."
  type        = string
}

variable "backup_secondary_location" {
  description = "Secondary Azure region (must differ from primary_location). Continuous backups are kept in every account region, so this gives an off-region backup copy."
  type        = string

  validation {
    condition     = length(var.backup_secondary_location) > 0
    error_message = "backup_secondary_location must be set to a region different from primary_location."
  }
}

resource "azurerm_cosmosdb_account" "mongo" {
  name                = "cosmosmongo-hostelmanagement13-68252"
  resource_group_name = var.resource_group_name
  location            = var.primary_location
  offer_type          = "Standard"
  kind                = "MongoDB"

  capabilities {
    name = "EnableMongo"
  }

  consistency_policy {
    consistency_level = "Session"
  }

  geo_location {
    location          = var.primary_location
    failover_priority = 0
  }

  # Secondary region: continuous-backup data is retained in every region of the
  # account, so this places a backup copy outside the primary region.
  geo_location {
    location          = var.backup_secondary_location
    failover_priority = 1
  }

  # Automated continuous backup with point-in-time restore (PITR), 30-day retention.
  backup {
    type = "Continuous"
    tier = "Continuous30Days"
  }

  lifecycle {
    prevent_destroy = true

    precondition {
      condition     = lower(replace(var.backup_secondary_location, " ", "")) != lower(replace(var.primary_location, " ", ""))
      error_message = "backup_secondary_location must be a different region from primary_location so backups are stored off-region."
    }
  }
}

output "cosmos_mongo_account_id" {
  value = azurerm_cosmosdb_account.mongo.id
}
