// ============================================
// Azure Translator Dashboard Infrastructure
// Bicep Template - Main
// ============================================

param location string = resourceGroup().location
param environmentName string
param applicationName string = 'translator-dashboard'
param serviceName string = 'translator'

// Variable configuration
var resourceToken = uniqueString(resourceGroup().id)
var abbrs = {
  appServicePlan: 'asp'
  appService: 'app'
  resourceGroup: 'rg'
  storageAccount: 'st'
}

var tags = {
  environment: environmentName
  application: applicationName
  created: utcNow('u')
}

// ============================================
// App Service Plan
// ============================================
resource appServicePlan 'Microsoft.Web/serverfarms@2022-09-01' = {
  name: '${abbrs.appServicePlan}-${serviceName}-${resourceToken}'
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: 'B1'  // Basic tier - suitable for small apps
    capacity: 1
  }
  properties: {
    reserved: true  // Required for Linux
  }
}

// ============================================
// App Service (Web App)
// ============================================
resource appService 'Microsoft.Web/sites@2022-09-01' = {
  name: '${abbrs.appService}-${serviceName}-${resourceToken}'
  location: location
  tags: tags
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.11'
      alwaysOn: false
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      detailedErrorLoggingEnabled: true
      httpLoggingEnabled: true
      requestTracingEnabled: true
      // Application settings
      appSettings: [
        {
          name: 'FLASK_ENV'
          value: environmentName
        }
        {
          name: 'FLASK_DEBUG'
          value: 'False'
        }
        {
          name: 'PORT'
          value: '8000'
        }
        {
          name: 'WEBSITE_RUN_FROM_PACKAGE'
          value: '1'
        }
        {
          name: 'ENABLE_ORYX_BUILD'
          value: 'true'
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
      ]
    }
    httpsOnly: true
  }

  // Web app configuration resource
  resource webAppConfig 'config@2022-09-01' = {
    name: 'web'
    properties: {
      numberOfWorkers: 1
      defaultDocuments: [
        'Default.htm'
        'Default.html'
        'index.html'
      ]
    }
  }
}

// ============================================
// App Service Logging Configuration
// ============================================
resource appServiceLogging 'Microsoft.Web/sites/config@2022-09-01' = {
  parent: appService
  name: 'logs'
  properties: {
    applicationLogs: {
      fileSystemLevel: 'Warning'
    }
    httpLogs: {
      fileSystemLevel: 'Warning'
      retentionInDays: 7
    }
    failedRequestsTracing: {
      enabled: true
    }
    detailedErrorMessages: {
      enabled: true
    }
  }
}

// ============================================
// Outputs
// ============================================
output appServiceName string = appService.name
output appServiceId string = appService.id
output appServiceUrl string = 'https://${appService.properties.defaultHostName}'
output appServicePlanId string = appServicePlan.id
output resourceGroupName string = resourceGroup().name
