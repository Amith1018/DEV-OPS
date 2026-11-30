# Highly Available Hospital Website --- AWS Cloud Architecture

> **CLOUDNEX 2K26 \| Round 1: Cloud Architecture Design**\
> **Project type:** Cloud architecture proposal (design only)

## 1. Project Overview

Design a secure, scalable, and highly available hospital website using
AWS services. The platform will allow patients to explore hospital
services, view doctors, register, and request appointments. Hospital
staff can manage appointments and relevant website information.

**Round 1 objective:** Present a technically sound AWS architecture,
explain the purpose of each service, and show how the design handles
traffic growth, infrastructure failures, security, and cost.

> This README describes the proposed architecture. It does not claim
> that AWS resources have already been created or deployed.

## 2. Requirements

### Functional requirements

-   Patient registration and login
-   View hospital departments and doctor information
-   Request and manage appointments
-   Hospital administration dashboard
-   Store website documents and images

### Cloud and non-functional requirements

-   High availability across multiple Availability Zones
-   Scale application capacity as traffic changes
-   Protect application and patient data
-   Monitor infrastructure health
-   Support backup and recovery
-   Keep operating costs controlled

## 3. Proposed AWS Architecture

``` mermaid
flowchart TB
    U[Patients, Doctors and Admin] --> R53[Amazon Route 53]
    R53 --> WAF[AWS WAF]
    WAF --> ALB[Application Load Balancer<br/>Public subnets in two AZs]

    subgraph VPC[AWS VPC - ap-south-1 Mumbai]
      subgraph AZA[Availability Zone A]
        PUBA[Public subnet A]
        APPA[Private application subnet A]
        DBA[Private database subnet A]
        EC2A[EC2 application instance A]
        PUBA --- ALB
        APPA --- EC2A
      end

      subgraph AZB[Availability Zone B]
        PUBB[Public subnet B]
        APPB[Private application subnet B]
        DBB[Private database subnet B]
        EC2B[EC2 application instance B]
        PUBB --- ALB
        APPB --- EC2B
      end

      ALB --> EC2A
      ALB --> EC2B
      EC2A --> RDS[(Amazon RDS for MySQL<br/>Multi-AZ primary)]
      EC2B --> RDS
      RDS -. standby/failover .-> RDSB[(Standby DB in another AZ)]
    end

    EC2A --> S3[Amazon S3<br/>Private object storage]
    EC2B --> S3
    CW[Amazon CloudWatch] -. metrics and alarms .-> EC2A
    CW -. metrics and alarms .-> EC2B
    IAM[IAM roles and policies] -. permissions .-> EC2A
    IAM -. permissions .-> EC2B
```

**Architecture flow**

1.  Users access the hospital website through its domain.
2.  Route 53 resolves the domain to the application entry point.
3.  AWS WAF helps filter common web attacks.
4.  The Application Load Balancer distributes requests across healthy
    application instances.
5.  The application runs on EC2 instances in private subnets across two
    Availability Zones.
6.  An Auto Scaling Group maintains the desired EC2 capacity and can add
    or replace instances according to configured policies.
7.  The application connects to a private Amazon RDS for MySQL database
    configured for Multi-AZ availability.
8.  Amazon S3 stores uploaded documents and images in a private bucket.
9.  Amazon CloudWatch collects metrics and supports alarms for
    monitoring.

## 4. AWS Services and Why They Are Used

  -----------------------------------------------------------------------
  AWS service                         Purpose in this design
  ----------------------------------- -----------------------------------
  Amazon Route 53                     DNS and domain routing

  Amazon VPC                          Isolated network for cloud
                                      resources

  Internet Gateway                    Internet connectivity for
                                      public-facing resources

  Public subnets                      Host the internet-facing load
                                      balancer

  Private subnets                     Host application instances and
                                      database resources

  AWS WAF                             Helps protect the web application
                                      from common web exploits

  Application Load Balancer           Routes requests to healthy
                                      application targets

  Amazon EC2                          Runs the hospital website backend

  EC2 Auto Scaling                    Adjusts application instance
                                      capacity

  Amazon RDS for MySQL                Stores application data

  RDS Multi-AZ                        Provides database standby and
                                      automatic failover support

  Amazon S3                           Stores documents and images

  Amazon CloudWatch                   Monitors metrics, logs, and alarms

  AWS IAM                             Controls access using roles and
                                      least-privilege policies

  AWS Certificate Manager             Provides TLS certificates for HTTPS
  -----------------------------------------------------------------------

## 5. Proposed Network Plan

**AWS Region:** Asia Pacific (Mumbai) --- `ap-south-1`\
**VPC CIDR:** `10.0.0.0/16`

  -----------------------------------------------------------------------
  Subnet            CIDR              Availability Zone Purpose
  ----------------- ----------------- ----------------- -----------------
  Public subnet A   `10.0.1.0/24`     AZ A              Load balancer

  Public subnet B   `10.0.2.0/24`     AZ B              Load balancer

  Private           `10.0.11.0/24`    AZ A              EC2 application
  application                                           
  subnet A                                              

  Private           `10.0.12.0/24`    AZ B              EC2 application
  application                                           
  subnet B                                              

  Private database  `10.0.21.0/24`    AZ A              RDS subnet group
  subnet A                                              

  Private database  `10.0.22.0/24`    AZ B              RDS subnet group
  subnet B                                              
  -----------------------------------------------------------------------

The database is not publicly accessible. Application instances should
not accept direct public internet traffic.

## 6. Proposed Compute and Database Configuration

These are initial design values, not mandatory production sizing. Final
sizing should be based on workload, testing, and budget.

### EC2 and Auto Scaling

-   Application: Python web backend (for example, Flask or Django)
-   Operating system: Ubuntu Server
-   Initial desired capacity: 2 instances across two Availability Zones
-   Example minimum capacity: 2
-   Example maximum capacity: 4
-   Scaling policy: target tracking using average CPU utilization,
    initially around 60%
-   Load balancer health checks: enabled

### Amazon RDS

-   Engine: MySQL
-   Deployment: Multi-AZ
-   Public access: Disabled
-   Encryption: Enabled
-   Automated backups: Enabled
-   Database access: Only from the application security group

## 7. Security Design

Use security groups as a restricted, layered access control system.

  -----------------------------------------------------------------------
  Security group                      Inbound access
  ----------------------------------- -----------------------------------
  ALB security group                  HTTPS `443` from permitted internet
                                      sources

  EC2 security group                  Application port only from the ALB
                                      security group

  RDS security group                  MySQL `3306` only from the EC2
                                      security group
  -----------------------------------------------------------------------

Additional controls: - Redirect HTTP traffic to HTTPS. - Use IAM roles
for EC2 instead of storing long-lived AWS access keys on servers. -
Apply least-privilege IAM policies. - Keep RDS and application instances
in private subnets. - Enable encryption for database storage, backups,
and S3 objects. - Keep the S3 bucket private and grant access only to
authorized application roles. - Store application secrets securely, such
as with AWS Secrets Manager. - Use AWS WAF managed rules and review logs
and alarms. - Protect administrative accounts and restrict access to
management interfaces.

## 8. High Availability and Failure Handling

  -----------------------------------------------------------------------
  Possible failure                    Expected design response
  ----------------------------------- -----------------------------------
  One EC2 instance becomes unhealthy  ALB stops routing new requests to
                                      that unhealthy target; Auto Scaling
                                      can replace it

  Traffic increases                   Auto Scaling can add EC2 instances
                                      within configured limits

  One Availability Zone has an outage Resources in the other AZ can
                                      continue serving traffic, subject
                                      to capacity and dependencies

  RDS primary database fails          RDS Multi-AZ can fail over to its
                                      standby

  A file is accidentally deleted      S3 versioning can help recover
                                      previous object versions if enabled

  CPU or application health degrades  CloudWatch metrics and alarms help
                                      operators detect the issue
  -----------------------------------------------------------------------

**Important:** Multi-AZ improves availability but is not a substitute
for backups. A standby database is not a read-scaling replica.

## 9. Monitoring and Cost Optimization

### Monitoring

-   CloudWatch metrics for EC2 CPU, network, and status checks
-   Application and system logs
-   ALB request count, target response time, and healthy host metrics
-   RDS CPU, storage, connections, and availability metrics
-   CloudWatch alarms for defined thresholds

### Cost optimization

-   Choose EC2 and RDS sizes based on measured demand.
-   Set Auto Scaling limits to prevent uncontrolled growth.
-   Configure AWS Budgets and billing alerts.
-   Apply S3 lifecycle policies to old files.
-   Remove unused resources after testing.
-   Review NAT Gateway, data transfer, load balancer, and storage
    charges.

## 10. Design Assumptions and Limitations

-   The architecture is a proposed design for the competition, not a
    deployed production system.
-   The application is assumed to be a web-based hospital information
    and appointment platform.
-   Actual patient medical records require additional privacy,
    compliance, access auditing, retention, and operational controls
    before production use.
-   High availability depends on correct configuration, health checks,
    sufficient capacity, and application-level resilience.
-   A multi-AZ design does not guarantee uninterrupted service during
    every possible failure.
-   DNS, certificates, secrets management, backups, and
    disaster-recovery objectives must be configured and tested.

## 11. Round 1 Presentation Plan

Use this order when explaining the design to judges:

1.  **Problem:** Explain the need for a secure and continuously
    available hospital website.
2.  **Requirements:** State availability, scalability, security,
    monitoring, and recovery needs.
3.  **Architecture:** Walk through the diagram from user request to
    application and database.
4.  **Networking:** Explain the VPC, two Availability Zones, and
    public/private subnets.
5.  **Service choices:** Justify EC2, ALB, Auto Scaling, RDS Multi-AZ,
    S3, and CloudWatch.
6.  **Failure handling:** Explain what happens when an EC2 instance or
    database primary fails.
7.  **Security and cost:** Explain access restrictions, encryption,
    monitoring, and budget controls.

### Short closing statement

> We designed a highly available hospital website on AWS using a
> multi-AZ network, an Application Load Balancer, EC2 Auto Scaling, and
> Amazon RDS Multi-AZ. The design separates public entry points from
> private application and database resources, while adding monitoring,
> security controls, and cost management. Our goal is to provide a
> scalable and resilient foundation for hospital services.

------------------------------------------------------------------------

**Prepared for:** CLOUDNEX 2K26 --- Round 1: Cloud Architecture Design\
**Project:** Highly Available Hospital Website
